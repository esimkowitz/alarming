import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import UIKit
import UserNotifications
import WidgetKit

/// What the app should be showing because of an alarm, if anything.
struct AlarmSession: Equatable {
    enum Phase: String {
        case ringing, challenge
        /// Asking whether the user is awake.
        case check
        /// Nothing to show yet: the wake-up check rings at `deadline`.
        case waiting
    }

    var alarmId: String
    var phase: Phase
    var snoozesLeft: Int
    /// How many of its challenges are finished.
    var challengesDone = 0
    /// When the alarm rings again unless the user answers.
    var deadline: Date?
    /// The app's own sound is playing, but the media volume is very low.
    var soundIsQuiet = false
    /// Whether the challenge plays a sound.
    var soundInChallenge = false
    /// A challenge comes before the end of the alarm.
    var asksForChallenge = false
}

/// What came of changing or switching an alarm from outside the app.
enum ChangeOutcome: Sendable {
    case done(BookEntry)
    case unknown
    case refused(SwitchRefusal)
}

/// Carries out the decisions made by `AlarmRules` in AlarmKit, and remembers
/// where each alarm is.
///
/// Everything here must work without JavaScript: iOS starts the app in the
/// background to run a Lock Screen button, and JavaScript may load later or
/// not at all.
@MainActor
final class AlarmEngine {
    static let shared = AlarmEngine()

    var onSessionChange: ((AlarmSession?) -> Void)?
    /// There is something new in `outsideChanges`.
    var onOutsideChange: (() -> Void)?

    private let manager = AlarmManager.shared
    private let store = AlarmStore()
    private let sounds = SoundLibrary(
        originals: Bundle.main.bundleURL, folder: .libraryDirectory.appending(path: "Sounds"))
    private let challengeSound = ChallengeSound()
    private let notices = RingNotices()
    private let stuckActivity: StuckActivity
    /// When a ringing alarm last ended, in any way.
    private var lastRingEnded = Date.distantPast
    /// How many changes are under way that may use sounds not yet in `records`.
    private var changesUsingSounds = 0
    /// The alarm that lets the user hear a sound at the alarm volume. Not in `records`,
    /// so that it opens no screen and is not part of a morning.
    private var test: (id: UUID, sound: RingSound)?
    private var records: [AlarmRecord]
    private var lastWork: Task<Void, Never>?
    private var lastSession: AlarmSession?

    private init() {
        records = store.load()
        stuckActivity = StuckActivity(sounds: sounds)

        Task {
            for await alarms in manager.alarmUpdates {
                stuckActivity.alarmsChanged(alarms)
                publishSession()
            }
        }
        challengeSound.onVolumeChange = { [weak self] in self?.publishSession() }
        observe(UIApplication.didEnterBackgroundNotification) { $0.leaveApp(&$1) }
        observe(UIApplication.willEnterForegroundNotification) { engine, record in
            // Opening the app while the alarm rings should show it ringing
            engine.isRinging(record) ? [] : engine.rules.extendChallenge(&record)
        }
        NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.publishSession()
                self?.publishNotices()
                self?.challengeSound.resume()
            }
        }
    }

    // MARK: - Permission

    var authorization: AlarmManager.AuthorizationState { manager.authorizationState }

    func requestAuthorization() async throws -> AlarmManager.AuthorizationState {
        try await manager.requestAuthorization()
    }

    var noticeAuthorization: UNAuthorizationStatus {
        get async { await notices.authorization }
    }

    /// For the alarms that are already set as well.
    func requestNoticeAuthorization() async throws -> UNAuthorizationStatus {
        let status = try await notices.requestAuthorization()
        publishNotices()
        return status
    }

    /// With the app open, an alarm that waits for an answer needs none. Leaving it unanswered sets its next
    /// ring, which brings them back.
    private func publishNotices(ringing: Set<UUID>? = nil) {
        let ringing = ringing ?? ringingIDs
        let isOpen = UIApplication.shared.applicationState == .active
        let waiting = records.filter { !isOpen || !($0.needsAnswer || isRinging($0, among: ringing)) }
        notices.set(rules.notices(waiting), ringing: isOpen ? [] : ringing)
    }

    // MARK: - Alarms

    /// The user saved an alarm in the app, switched on or off.
    func save(_ entry: BookEntry) async throws {
        try await withSounds(for: entry.isOn ? [entry.plan] : []) {
            try await self.inOrder {
                if entry.isOn {
                    try await self.schedule(entry.plan)
                } else {
                    try await self.unschedule(entry.plan.id)
                }
                // Only once iOS has it, so a failure leaves what widgets show as it was
                self.store.book.save(entry)
            }
        }
    }

    /// The user deleted an alarm.
    func remove(_ id: String) async throws {
        try await inOrder {
            try await self.unschedule(id)
            self.store.book.delete(id)
        }
    }

    /// Takes every alarm the app has, switched off too.
    ///
    /// - Returns: The one-time alarms that are done and should be switched off.
    func sync(_ entries: [BookEntry]) async throws -> [String] {
        var book = store.book
        book.replace(with: entries)
        let finished = try await withSounds(for: book.entries.filter(\.isOn).map(\.plan)) {
            try await self.inOrder {
                // Read again: a switch may have come in while the sounds were written
                var book = self.store.book
                book.replace(with: entries)
                self.store.book = book

                let own = [self.test?.id, self.stuckActivity.alarmID]
                let alarms = try self.manager.alarms.filter { !own.contains($0.id) }
                let result = self.rules.sync(
                    plans: book.entries.filter(\.isOn).map(\.plan), records: self.records,
                    live: Set(alarms.map(\.id)),
                    ringing: Set(alarms.filter { $0.state == .alerting }.map(\.id)))
                self.records = result.records
                try await self.run(result.effects)
                self.store.book.finished(result.finished)
                return result.finished
            }
        }
        if changesUsingSounds == 0 {
            let used = records.flatMap { [$0.plan.firstSound, $0.plan.steadySound] }
            sounds.removeAll(except: Set(used + [test?.sound].compactMap(\.self)))
        }
        return finished
    }

    private func schedule(_ plan: AlarmPlan) async throws {
        let index = records.firstIndex { $0.plan.id == plan.id }
        let result = rules.set(plan, replacing: index.map { records[$0] })
        // Save only once iOS has the alarm, so a failure leaves the old one in place
        try await run(result.effects)
        records.removeAll { $0.plan.id == plan.id }
        records.append(result.record)
    }

    private func unschedule(_ id: String) async throws {
        guard let record = records.first(where: { $0.plan.id == id }) else { return }
        records.removeAll { $0.plan.id == id }
        try await run(rules.remove(record))
    }

    // MARK: - Outside the app

    /// The switch in Control Center. It is refused while it would be a way out of a morning, and the
    /// control then shows what it showed before.
    @discardableResult
    func switchAlarm(_ id: String, on: Bool) async throws -> ChangeOutcome {
        guard let entry = entry(id) else { return .unknown }
        let plan = entry.plan
        return try await withSounds(for: on ? [plan] : []) {
            try await self.inOrder {
                let record = self.records.first { $0.plan.id == id }
                if on {
                    switch self.rules.switchOn(record, ringing: record.map(self.isRinging) ?? false) {
                    case .set: try await self.schedule(plan)
                    case .isSet: break
                    case .refused(let refusal): return self.refuse(refusal)
                    }
                } else {
                    if let record,
                        let refusal = self.rules.switchOffRefusal(record, ringing: self.isRinging(record))
                    {
                        return self.refuse(refusal)
                    }
                    try await self.unschedule(id)
                }
                self.store.book.switchFromOutside(id, on: on)
                self.onOutsideChange?()
                return .done(BookEntry(plan: plan, title: entry.title, isOn: on))
            }
        }
    }

    private func refuse(_ refusal: SwitchRefusal) -> ChangeOutcome {
        // The control shows what was pressed until it is told otherwise
        ControlCenter.shared.reloadAllControls()
        return .refused(refusal)
    }

    func setTemplate(_ plan: AlarmPlan) {
        store.template = plan
    }

    /// Sets an alarm that the app's database gets later.
    ///
    /// - Returns: Nil if the app has never said what a new alarm is like.
    func create(
        hour: Int, minute: Int, repeatDays: [Int], name: String?, canSnooze: Bool = true
    ) async throws -> BookEntry? {
        guard let template = store.template else { return nil }
        let entry = template.newEntry(
            // In lowercase, as the app writes its own
            id: UUID().uuidString.lowercased(), hour: hour, minute: minute, repeatDays: repeatDays, name: name,
            canSnooze: canSnooze)
        try await withSounds(for: [entry.plan]) {
            try await self.inOrder {
                try await self.schedule(entry.plan)
                self.store.book.create(entry)
                self.onOutsideChange?()
            }
        }
        return entry
    }

    /// Changing anything, or switching off, is refused while the alarm's morning is under way.
    func change(_ id: String, _ change: AlarmChange) async throws -> ChangeOutcome {
        guard let entry = entry(id) else { return .unknown }
        let changed = entry.changed(change, snoozesIfAllowed: max(1, store.template?.maxSnoozes ?? 3))
        // Only the switch: what the switch in Control Center does
        if changed.plan == entry.plan {
            guard let isOn = change.isOn else { return .done(entry) }
            return try await switchAlarm(id, on: isOn)
        }
        return try await withSounds(for: changed.isOn ? [changed.plan] : []) {
            try await self.inOrder {
                if let refusal = self.refusalToChange(id) { return .refused(refusal) }
                if changed.isOn {
                    try await self.schedule(changed.plan)
                } else {
                    try await self.unschedule(id)
                }
                self.store.book.edit(changed)
                self.onOutsideChange?()
                return .done(changed)
            }
        }
    }

    /// Deletes all of them, or none if one of their mornings is under way.
    func delete(_ ids: [String]) async throws -> SwitchRefusal? {
        try await inOrder {
            if let refusal = ids.lazy.compactMap({ self.refusalToChange($0) }).first { return refusal }
            for id in ids {
                try await self.unschedule(id)
                self.store.book.deleteFromOutside(id)
            }
            self.onOutsideChange?()
            return nil
        }
    }

    private func refusalToChange(_ id: String) -> SwitchRefusal? {
        records.first { $0.plan.id == id }.flatMap {
            rules.switchOffRefusal($0, ringing: isRinging($0))
        }
    }

    /// Siri's snooze: the button on the ringing alarm, with the alarm's own length and limit.
    func snoozeFromOutside(_ id: String) async throws -> AnswerRefusal? {
        guard let record = records.first(where: { $0.plan.id == id }) else { return .notRinging }
        let ring = isRinging(record) ? currentRing(record) : nil
        if let refusal = rules.snoozeRefusal(record, ringing: ring) { return refusal }
        try await snooze(id, ring: ring)
        return nil
    }

    /// Siri's dismiss: the same as Stop, so a challenge still has to be finished.
    func dismissFromOutside(_ id: String) async throws -> AnswerRefusal? {
        guard let record = records.first(where: { $0.plan.id == id }) else { return .notRinging }
        if let refusal = rules.dismissRefusal(record, ringing: isRinging(record)) { return refusal }
        try await stop(id)
        return nil
    }

    func needsAnswer(_ id: String) -> Bool {
        records.first { $0.plan.id == id }?.needsAnswer ?? false
    }

    /// Ringing or snoozed, for Siri to know which alarm "this one" is.
    func trigger(_ id: String) -> (ringing: Bool, snoozed: Bool) {
        guard let record = records.first(where: { $0.plan.id == id }) else { return (false, false) }
        return (isRinging(record), record.phase == .snoozed)
    }

    /// What the app's database does not have yet, until `outsideSaved`.
    var outsideChanges: [(id: String, change: OutsideChange, entry: BookEntry?)] {
        store.book.waiting.map { ($0.id, $0.change, $0.entry.map(asItIs)) }
    }

    func outsideSaved(_ revisions: [String: Int]) {
        store.book.outsideSaved(revisions)
    }

    /// Every alarm, for Siri.
    var entries: [BookEntry] { store.book.entries.map(asItIs) }

    func entry(_ id: String) -> BookEntry? { store.book[id].map(asItIs) }

    private func asItIs(_ entry: BookEntry) -> BookEntry {
        rules.asItIs(entry, record: records.first { $0.plan.id == entry.plan.id })
    }

    func setStreak(_ streak: Streak) {
        store.streak = streak
        publishWidgets()
    }

    /// Writes what the widgets and the control show, and redraws them if that changed.
    private func publishWidgets() {
        let rules = rules
        var snapshot = WidgetSnapshot(streak: store.streak.adding(store.log))
        snapshot.zone = TimeZone.current.identifier
        for entry in entries {
            let record = records.first { $0.plan.id == entry.plan.id }
            snapshot.alarms.append(
                .init(
                    id: entry.plan.id, title: entry.title, hour: entry.plan.hour, minute: entry.plan.minute,
                    isOn: entry.isOn))
            guard entry.isOn, let record else { continue }
            snapshot.rings += rules.widgetRings(record, title: entry.title)
        }
        snapshot.rings = Array(snapshot.rings.sorted { $0.at < $1.at }.prefix(60))

        let old = store.snapshot
        guard snapshot != old else { return }
        store.snapshot = snapshot
        if snapshot.alarms != old.alarms { AlarmShortcutsHook.alarmsChanged() }
        WidgetCenter.shared.reloadAllTimelines()
        ControlCenter.shared.reloadAllControls()
    }

    /// Writes the sounds before anything is scheduled with them. Not part of
    /// `inOrder`, so that a button never has to wait for it.
    private func withSounds<T>(
        for plans: [AlarmPlan], _ work: @MainActor () async throws -> T
    ) async throws -> T {
        // Someone may save an alarm and lock the phone at once
        let assertion = UIApplication.shared.beginBackgroundTask()
        changesUsingSounds += 1
        defer {
            changesUsingSounds -= 1
            UIApplication.shared.endBackgroundTask(assertion)
        }
        await Task.detached(priority: .userInitiated) { [sounds] in
            for sound in Set(plans.flatMap { [$0.firstSound, $0.steadySound] }) {
                do { try sounds.prepare(sound) } catch {
                    // The alarm falls back to the original sound
                    NSLog("[ExpoAlarm] Could not write %@: %@", sound.fileName, String(describing: error))
                }
            }
        }.value
        return try await work()
    }

    // MARK: - Test

    /// Rings in a moment with the sound of a plan. Only a real alarm sounds at the
    /// alarm volume, which an app can neither read nor play at.
    func startTest(_ plan: AlarmPlan) async throws {
        let id = UUID()
        let previous = test?.id
        test = (id, plan.steadySound)
        if let previous { end(previous) }

        try await withSounds(for: [plan]) {
            try await self.inOrder {
                // It may have been stopped while the sound was written
                guard self.test?.id == id else { return }
                try await self.schedule(
                    id, .at(.fixed(.now + Self.testDelay)), plan, ring: .main, .none, plan.steadySound)
                if self.test?.id != id { self.end(id) }
            }
        }
    }

    func stopTest() {
        guard let id = test?.id else { return }
        if isRinging(id) { mayLeaveStuckActivity() }
        test = nil
        end(id)
    }

    /// iOS may ignore an alarm set for a time that has passed once it gets it.
    private static let testDelay: TimeInterval = 1

    private func end(_ id: UUID) {
        if isRinging(id) { try? manager.stop(id: id) }
        // Throws when iOS has already removed the alarm, which is fine
        try? manager.cancel(id: id)
    }

    // MARK: - Buttons

    /// - Parameter ring: Which ring was stopped. Nil finds the one ringing now.
    func stop(_ id: String, ring: Ring? = nil) async throws {
        mayLeaveStuckActivity()
        try await update(id) { $0.stop(&$1, ring: ring ?? self.currentRing($1)) }
    }

    func snooze(_ id: String, ring: Ring? = nil) async throws {
        mayLeaveStuckActivity()
        try await update(id) { $0.snooze(&$1, ring: ring ?? self.currentRing($1)) }
    }

    /// The alarms that are snoozed, soonest first.
    var snoozes: [(alarmId: String, until: Date)] {
        records.compactMap { record in
            rules.snoozedUntil(record).map { (alarmId: record.plan.id, until: $0) }
        }.sorted { $0.until < $1.until }
    }

    /// The button on a countdown. A waiting challenge only needs the app to open.
    func dismissEarly(_ id: String) async throws {
        try await update(id) { $0.dismissEarly(&$1) }
    }

    func extendChallenge(_ id: String) async throws {
        // After every right answer, so widgets are left alone: they show nothing of it
        try await update(id, changesWidgets: false) { $0.extendChallenge(&$1) }
    }

    func setChallengeSound(_ id: String, isOn: Bool) async throws {
        try await update(id, changesWidgets: false) { $0.setChallengeSound(&$1, isOn: isOn) }
    }

    func finishChallenge(_ id: String, number: Int, details: String?) async throws {
        try await update(id) { $0.finishChallenge(&$1, number: number, details: details) }
    }

    func confirmAwake(_ id: String) async throws {
        try await update(id) { $0.confirmAwake(&$1) }
    }

    // MARK: - Session

    var session: AlarmSession? { session(ringing: ringingIDs) }

    private func session(ringing: Set<UUID>) -> AlarmSession? {
        for record in records where isRinging(record, among: ringing) {
            let ring = currentRing(record, among: ringing)
            if record.isChecking, ring == .followUp {
                return AlarmSession(alarmId: record.plan.id, phase: .check, snoozesLeft: 0)
            }
            let used = ring == .main ? 0 : record.snoozesUsed
            let canSnooze = ring == .main || record.phase != .challenge
            return AlarmSession(
                alarmId: record.plan.id, phase: .ringing,
                snoozesLeft: canSnooze ? max(0, record.plan.maxSnoozes - used) : 0,
                asksForChallenge: rules.asksForChallenge(record, ring: ring))
        }
        if let record = records.first(where: \.needsAnswer) {
            return AlarmSession(
                alarmId: record.plan.id, phase: record.phase == .asking ? .check : .challenge, snoozesLeft: 0,
                challengesDone: record.challengesDone, deadline: record.followUp?.at,
                soundIsQuiet: challengeSound.isQuiet, soundInChallenge: record.soundsInChallenge,
                asksForChallenge: record.phase == .challenge)
        }
        guard let record = records.first(where: { $0.phase == .check }) else { return nil }
        return AlarmSession(
            alarmId: record.plan.id, phase: .waiting, snoozesLeft: 0, deadline: record.followUp?.at)
    }

    /// Plays what the app itself should be playing now, if anything.
    private func playSound(ringing: Set<UUID>) {
        guard UIApplication.shared.applicationState != .background else { return challengeSound.play(nil) }
        if let record = records.first(where: { isRinging($0, among: ringing) }) {
            challengeSound.play(sounds.playableURL(record.plan.steadySound), after: 1.5)
        } else if let record = records.first(where: \.needsAnswer), record.soundsInChallenge {
            challengeSound.play(sounds.playableURL(record.plan.steadySound))
        } else {
            challengeSound.play(nil)
        }
    }

    private func publishSession() {
        // Read once, as each read asks AlarmKit for its whole list
        let ringing = ringingIDs
        playSound(ringing: ringing)
        clearStuckActivity(ringing: ringing)
        let session = self.session(ringing: ringing)
        guard session != lastSession else { return }
        lastSession = session
        // It may ring with the app open
        publishNotices(ringing: ringing)
        onSessionChange?(session)
    }

    /// Call it when a ringing alarm ends, in any way. Locked, there is no Dynamic Island.
    private func mayLeaveStuckActivity() {
        guard UIApplication.shared.isProtectedDataAvailable else { return }
        store.stuckActivityTries = 2
        lastRingEnded = .now
    }

    private func clearStuckActivity(ringing: Set<UUID>) {
        stuckActivity.show(countdown)
        guard UIApplication.shared.applicationState == .active, mayClearStuckActivity(ringing: ringing) else { return }
        stuckActivity.clear(from: lastRingEnded + 2) { [weak self] in
            self?.countdown
        } ifAllowed: { [weak self] in
            self.map { $0.mayClearStuckActivity(ringing: $0.ringingIDs) } ?? false
        } resetCountdowns: { [weak self] in
            await self?.resetCountdowns()
        } onRing: { [weak self] in
            self?.store.stuckActivityTries -= 1
        } onDone: { [weak self] in
            self?.store.stuckActivityTries = 0
        }
    }

    private func mayClearStuckActivity(ringing: Set<UUID>) -> Bool {
        store.stuckActivityTries > 0 && hasDynamicIsland
            && authorization == .authorized && ActivityAuthorizationInfo().areActivitiesEnabled
            && !isTesting && !records.contains(where: { isRinging($0, among: ringing) })
            && rules.canRingSilently(records)
    }

    /// The next one, as the Live Activity of its alarm shows it.
    private var countdown: StuckActivity.Countdown? {
        let next = records.filter { $0.phase != .idle && $0.phase != .finished }
            .compactMap { record in record.followUp.map { (record: record, at: $0.at) } }
            .filter { $0.at > .now }
            .min { $0.at < $1.at }
        return next.map { .init(title: Self.countdownTitle($0.record.plan, rules.nextButton($0.record)), date: $0.at) }
    }

    /// Their time stays the same.
    private func resetCountdowns() async {
        for id in records.map(\.plan.id) {
            do {
                try await update(id, changesWidgets: false) { $0.resetCountdown(&$1) }
            } catch {
                // The one that is set still rings
                NSLog("[ExpoAlarm] Could not set a countdown again: %@", String(describing: error))
            }
        }
    }

    /// Whether the test alarm rings, or is about to. `test` alone also stays when it is stopped outside the app.
    private var isTesting: Bool {
        guard let test, let alarms = try? manager.alarms else { return false }
        return alarms.contains { $0.id == test.id }
    }

    /// Phones without one have less room around the screen, on every side.
    private var hasDynamicIsland: Bool {
        let windows = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }
        return windows.contains { window in
            let insets = window.safeAreaInsets
            return window.traitCollection.userInterfaceIdiom == .phone
                && max(insets.top, insets.left, insets.right) > 50
        }
    }

    /// The alarms that ring at this moment.
    private var ringingIDs: Set<UUID> {
        Set(((try? manager.alarms) ?? []).filter { $0.state == .alerting }.map(\.id))
    }

    private func isRinging(_ id: UUID) -> Bool { ringingIDs.contains(id) }

    private func isRinging(_ record: AlarmRecord) -> Bool { isRinging(record, among: ringingIDs) }

    private func isRinging(_ record: AlarmRecord, among ringing: Set<UUID>) -> Bool {
        ringing.contains(record.mainID) || record.followUp.map { ringing.contains($0.id) } == true
            || record.backups.contains { ringing.contains($0.id) }
    }

    private func currentRing(_ record: AlarmRecord) -> Ring { currentRing(record, among: ringingIDs) }

    private func currentRing(_ record: AlarmRecord, among ringing: Set<UUID>) -> Ring {
        if let backup = record.backups.first(where: { ringing.contains($0.id) }) { return backup.ring }
        return ringing.contains(record.mainID) ? .main : .followUp
    }

    // MARK: - Log

    /// What happened since the app last copied it, oldest first.
    var log: [WakeEvent] { store.log }

    /// The app has these in its database now.
    func removeFromLog(_ ids: Set<String>) {
        store.log.removeAll { ids.contains($0.id.uuidString) }
        publishWidgets()
    }

    // MARK: - Doing the work

    private var rules: AlarmRules { AlarmRules(now: .now) }

    private func update(
        _ id: String, changesWidgets: Bool = true,
        _ rule: @escaping (AlarmRules, inout AlarmRecord) -> [AlarmEffect]
    ) async throws {
        try await inOrder(changesWidgets: changesWidgets) {
            guard let index = self.records.firstIndex(where: { $0.plan.id == id }) else { return }
            let effects = rule(self.rules, &self.records[index])
            self.store.save(self.records)
            try await self.run(effects)
        }
    }

    /// Runs one piece of work at a time. Scheduling is asynchronous, so a button
    /// press could otherwise land in the middle of a sync.
    private func inOrder<T>(
        changesWidgets: Bool = true, _ work: @escaping @MainActor () async throws -> T
    ) async throws -> T {
        let previous = lastWork
        let task = Task { @MainActor in
            await previous?.value
            defer {
                store.save(records)
                publishSession()
                publishNotices()
                if changesWidgets { publishWidgets() }
            }
            return try await work()
        }
        lastWork = Task { _ = try? await task.value }
        return try await task.value
    }

    /// Stops at the first failure: if the next ring could not be set, the
    /// current one must not be silenced.
    private func run(_ effects: [AlarmEffect]) async throws {
        for effect in effects {
            switch effect {
            case .scheduleMain(let id, let plan, let button, let sound):
                let time = Alarm.Schedule.Relative.Time(hour: plan.hour, minute: plan.minute)
                let days = plan.repeatDays.compactMap { Self.weekdays.indices.contains($0) ? Self.weekdays[$0] : nil }
                let schedule = Alarm.Schedule.Relative(time: time, repeats: days.isEmpty ? .never : .weekly(days))
                try await self.schedule(id, .at(.relative(schedule)), plan, ring: .main, button, sound)
            case .scheduleFollowUp(let followUp, let plan, let button, let sound):
                let time: RingTime =
                    stuckActivity.isClearing ? .at(.fixed(followUp.at)) : .countdown(to: followUp.at)
                try await self.schedule(followUp.id, time, plan, ring: .followUp, button, sound)
            case .scheduleBackup(let backup, let plan, let button):
                do {
                    try await self.schedule(
                        backup.id, .at(Self.schedule(backup, repeats: !plan.repeatDays.isEmpty)), plan,
                        ring: backup.ring, button, plan.steadySound)
                } catch {
                    NSLog("[ExpoAlarm] Could not set a backup alarm: %@", String(describing: error))
                }
            case .silence(let id):
                if isRinging(id) { try manager.stop(id: id) }
            case .cancel(let id):
                // Throws when iOS has already removed the alarm, which is fine
                try? manager.cancel(id: id)
            case .log(let event):
                store.log.append(event)
            }
        }
    }

    /// The red of the app icon
    static let red = Color(red: 0.933, green: 0.267, blue: 0.220)

    private static let weekdays: [Locale.Weekday] = [
        .sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday,
    ]

    private static func schedule(_ backup: Backup, repeats: Bool) -> Alarm.Schedule {
        guard backup.followsLocalTime else { return .fixed(backup.at) }
        let parts = Calendar.current.dateComponents([.hour, .minute, .weekday], from: backup.at)
        // Never means the next time the clock shows this, which may be the wrong day
        // for an alarm on certain weekdays. It is replaced long before it repeats.
        return .relative(
            .init(
                time: .init(hour: parts.hour ?? 0, minute: parts.minute ?? 0),
                repeats: repeats ? .weekly([weekdays[(parts.weekday ?? 1) - 1]]) : .never))
    }

    /// When to ring. Counting down to it shows a Live Activity, drawn by the widget extension.
    private enum RingTime {
        case at(Alarm.Schedule)
        case countdown(to: Date)
    }

    private func schedule(
        _ id: UUID, _ time: RingTime, _ plan: AlarmPlan, ring: Ring, _ button: SecondButton,
        _ sound: RingSound
    ) async throws {
        let stop: any LiveActivityIntent =
            plan.hasChallenge || button == .startChallenge || button == .wakeCheck
            ? StartChallengeIntent(alarmId: plan.id, ring: ring)
            : StopAlarmIntent(alarmId: plan.id, ring: ring)

        var secondButton: AlarmButton?
        var secondIntent: (any LiveActivityIntent)?
        switch button {
        case .snooze:
            secondButton = AlarmButton(text: "Snooze", textColor: .white, systemImageName: "moon.zzz")
            secondIntent = SnoozeAlarmIntent(alarmId: plan.id, ring: ring)
        case .startChallenge:
            secondButton = AlarmButton(
                text: "Start challenge", textColor: .white, systemImageName: "figure.walk")
            secondIntent = stop
        case .none, .wakeCheck:
            break
        }

        let alert = AlarmPresentation.Alert(
            title: button == .wakeCheck ? "Still up?" : "\(plan.label)", secondaryButton: secondButton,
            secondaryButtonBehavior: secondButton == nil ? nil : .custom)
        var presentation = AlarmPresentation(alert: alert)
        if case .countdown = time {
            presentation.countdown = .init(title: Self.countdownTitle(plan, button))
        }
        // Dismissing early must not skip the wake-up check
        let details = AlarmDetails(alarmId: plan.id, canDismiss: button != .wakeCheck)
        let attributes = AlarmAttributes(
            presentation: presentation, metadata: details,
            tintColor: Self.red)
        let alertSound: AlertConfiguration.AlertSound = sounds.playableName(sound).map { .named($0) } ?? .default

        var configuration: AlarmManager.AlarmConfiguration<AlarmDetails>
        switch time {
        case .at(let schedule):
            configuration = .alarm(
                schedule: schedule, attributes: attributes, stopIntent: stop, secondaryIntent: secondIntent,
                sound: alertSound)
        case .countdown(let date):
            configuration = .timer(
                duration: max(1, date.timeIntervalSinceNow), attributes: attributes, stopIntent: stop,
                secondaryIntent: secondIntent, sound: alertSound)
        }
        // Tells Siri which alarm this is
        if #available(iOS 27.0, *), test?.id != id {
            let entity = EntityIdentifier(for: ClockAlarmEntity.self, identifier: plan.id)
            switch time {
            case .at(let schedule):
                configuration = .alarm(
                    schedule: schedule, attributes: attributes, appEntityIdentifier: entity, stopIntent: stop,
                    secondaryIntent: secondIntent, sound: alertSound)
            case .countdown(let date):
                configuration = .timer(
                    duration: max(1, date.timeIntervalSinceNow), attributes: attributes,
                    appEntityIdentifier: entity, stopIntent: stop, secondaryIntent: secondIntent, sound: alertSound)
            }
        }
        _ = try await manager.schedule(id: id, configuration: configuration)
    }

    /// What the countdown is waiting for.
    private static func countdownTitle(_ plan: AlarmPlan, _ button: SecondButton) -> LocalizedStringResource {
        switch button {
        case .wakeCheck: "Checking you’re up"
        case .startChallenge: "Rings again soon"
        case .snooze: "\(plan.label) · Snoozed"
        case .none: "\(plan.label)"
        }
    }

    // MARK: - Leaving and returning

    /// Applies a rule to every alarm being answered when the app comes or goes,
    /// holding off suspension until iOS has the new alarm.
    private func observe(
        _ name: Notification.Name,
        _ rule: @escaping @MainActor (AlarmEngine, inout AlarmRecord) -> [AlarmEffect]
    ) {
        NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                for record in self.records where record.needsAnswer || self.isRinging(record) {
                    let assertion = UIApplication.shared.beginBackgroundTask()
                    Task {
                        try? await self.update(record.plan.id) { _, record in rule(self, &record) }
                        UIApplication.shared.endBackgroundTask(assertion)
                    }
                }
                self.publishSession()
            }
        }
    }

    private func leaveApp(_ record: inout AlarmRecord) -> [AlarmEffect] {
        guard isRinging(record) else { return rules.leaveApp(&record) }
        mayLeaveStuckActivity()
        return rules.leaveApp(&record, ringing: currentRing(record))
    }
}
