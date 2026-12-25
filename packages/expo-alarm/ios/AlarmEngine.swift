import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import UIKit

/// Saved by AlarmKit with each alarm, for a Live Activity to use.
struct AlarmDetails: AlarmMetadata {
    var alarmId: String
    var ring: Ring
}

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

    private let manager = AlarmManager.shared
    private let store = AlarmStore()
    private let sounds = SoundLibrary(
        originals: Bundle.main.bundleURL, folder: .libraryDirectory.appending(path: "Sounds"))
    private let challengeSound = ChallengeSound()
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

        Task {
            for await _ in manager.alarmUpdates { publishSession() }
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
                self?.challengeSound.resume()
            }
        }
    }

    // MARK: - Permission

    var authorization: AlarmManager.AuthorizationState { manager.authorizationState }

    func requestAuthorization() async throws -> AlarmManager.AuthorizationState {
        try await manager.requestAuthorization()
    }

    // MARK: - Alarms

    func set(_ plan: AlarmPlan) async throws {
        try await withSounds(for: [plan]) {
            try await self.inOrder {
                let index = self.records.firstIndex { $0.plan.id == plan.id }
                let result = self.rules.set(plan, replacing: index.map { self.records[$0] })
                // Save only once iOS has the alarm, so a failure leaves the old one in place
                try await self.run(result.effects)
                self.records.removeAll { $0.plan.id == plan.id }
                self.records.append(result.record)
            }
        }
    }

    func remove(_ id: String) async throws {
        try await inOrder {
            guard let record = self.records.first(where: { $0.plan.id == id }) else { return }
            self.records.removeAll { $0.plan.id == id }
            try await self.run(self.rules.remove(record))
        }
    }

    /// Returns the one-time alarms that are done and should be switched off.
    func sync(_ plans: [AlarmPlan]) async throws -> [String] {
        let finished = try await withSounds(for: plans) {
            try await self.inOrder {
                let alarms = try self.manager.alarms.filter { $0.id != self.test?.id }
                let result = self.rules.sync(
                    plans: plans, records: self.records,
                    live: Set(alarms.map(\.id)),
                    ringing: Set(alarms.filter { $0.state == .alerting }.map(\.id)))
                self.records = result.records
                try await self.run(result.effects)
                return result.finished
            }
        }
        if changesUsingSounds == 0 {
            let used = records.flatMap { [$0.plan.firstSound, $0.plan.steadySound] }
            sounds.removeAll(except: Set(used + [test?.sound].compactMap(\.self)))
        }
        return finished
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
                    id, .fixed(.now + Self.testDelay), plan, ring: .main, .none, plan.steadySound)
                if self.test?.id != id { self.end(id) }
            }
        }
    }

    func stopTest() {
        guard let id = test?.id else { return }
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
        try await update(id) { $0.stop(&$1, ring: ring ?? self.currentRing($1)) }
    }

    func snooze(_ id: String, ring: Ring? = nil) async throws {
        try await update(id) { $0.snooze(&$1, ring: ring ?? self.currentRing($1)) }
    }

    func extendChallenge(_ id: String) async throws {
        try await update(id) { $0.extendChallenge(&$1) }
    }

    func finishChallenge(_ id: String, number: Int, details: String?) async throws {
        try await update(id) { $0.finishChallenge(&$1, number: number, details: details) }
    }

    func confirmAwake(_ id: String) async throws {
        try await update(id) { $0.confirmAwake(&$1) }
    }

    // MARK: - Session

    var session: AlarmSession? {
        for record in records where isRinging(record) {
            if record.isChecking, currentRing(record) == .followUp {
                return AlarmSession(alarmId: record.plan.id, phase: .check, snoozesLeft: 0)
            }
            let ring = currentRing(record)
            let used = ring == .main ? 0 : record.snoozesUsed
            let canSnooze = ring == .main || record.phase != .challenge
            return AlarmSession(
                alarmId: record.plan.id, phase: .ringing,
                snoozesLeft: canSnooze ? max(0, record.plan.maxSnoozes - used) : 0)
        }
        if let record = records.first(where: \.needsAnswer) {
            return AlarmSession(
                alarmId: record.plan.id, phase: record.phase == .asking ? .check : .challenge, snoozesLeft: 0,
                challengesDone: record.challengesDone, deadline: record.followUp?.at,
                soundIsQuiet: challengeSound.isQuiet)
        }
        guard let record = records.first(where: { $0.phase == .check }) else { return nil }
        return AlarmSession(
            alarmId: record.plan.id, phase: .waiting, snoozesLeft: 0, deadline: record.followUp?.at)
    }

    /// The sound the app itself should be playing now, if any.
    private var soundToPlay: URL? {
        guard UIApplication.shared.applicationState != .background, !records.contains(where: isRinging),
            let plan = records.first(where: \.needsAnswer)?.plan, plan.soundInChallenge
        else { return nil }
        return sounds.playableURL(plan.steadySound)
    }

    private func publishSession() {
        challengeSound.play(soundToPlay)
        let session = session
        guard session != lastSession else { return }
        lastSession = session
        onSessionChange?(session)
    }

    private func isRinging(_ id: UUID?) -> Bool {
        guard let id, let alarms = try? manager.alarms else { return false }
        return alarms.contains { $0.id == id && $0.state == .alerting }
    }

    private func isRinging(_ record: AlarmRecord) -> Bool {
        isRinging(record.mainID) || isRinging(record.followUp?.id) || isRinging(record.backup?.id)
    }

    private func currentRing(_ record: AlarmRecord) -> Ring {
        if let backup = record.backup, isRinging(backup.id) { return backup.ring }
        return isRinging(record.mainID) ? .main : .followUp
    }

    // MARK: - Log

    /// What happened since the app last copied it, oldest first.
    var log: [WakeEvent] { store.log }

    /// The app has these in its database now.
    func removeFromLog(_ ids: Set<String>) {
        store.log.removeAll { ids.contains($0.id.uuidString) }
    }

    // MARK: - Doing the work

    private var rules: AlarmRules { AlarmRules(now: .now) }

    private func update(
        _ id: String, _ rule: @escaping (AlarmRules, inout AlarmRecord) -> [AlarmEffect]
    ) async throws {
        try await inOrder {
            guard let index = self.records.firstIndex(where: { $0.plan.id == id }) else { return }
            let effects = rule(self.rules, &self.records[index])
            self.store.save(self.records)
            try await self.run(effects)
        }
    }

    /// Runs one piece of work at a time. Scheduling is asynchronous, so a button
    /// press could otherwise land in the middle of a sync.
    private func inOrder<T>(_ work: @escaping @MainActor () async throws -> T) async throws -> T {
        let previous = lastWork
        let task = Task { @MainActor in
            await previous?.value
            defer {
                store.save(records)
                publishSession()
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
                try await self.schedule(id, .relative(schedule), plan, ring: .main, button, sound)
            case .scheduleFollowUp(let followUp, let plan, let button, let sound):
                try await self.schedule(followUp.id, .fixed(followUp.at), plan, ring: .followUp, button, sound)
            case .scheduleBackup(let backup, let plan, let button):
                do {
                    try await self.schedule(
                        backup.id, Self.schedule(backup, repeats: !plan.repeatDays.isEmpty), plan,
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
    private static let red = Color(red: 0.933, green: 0.267, blue: 0.220)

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

    private func schedule(
        _ id: UUID, _ schedule: Alarm.Schedule, _ plan: AlarmPlan, ring: Ring, _ button: SecondButton,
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
        let attributes = AlarmAttributes(
            presentation: AlarmPresentation(alert: alert),
            metadata: AlarmDetails(alarmId: plan.id, ring: ring), tintColor: Self.red)

        _ = try await manager.schedule(
            id: id,
            configuration: .alarm(
                schedule: schedule, attributes: attributes, stopIntent: stop, secondaryIntent: secondIntent,
                sound: sounds.playableName(sound).map { .named($0) } ?? .default))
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
        rules.leaveApp(&record, ringing: isRinging(record) ? currentRing(record) : nil)
    }
}
