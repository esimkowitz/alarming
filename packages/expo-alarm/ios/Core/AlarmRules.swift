import Foundation

/// Why an alarm cannot be switched off right now.
enum SwitchRefusal: Equatable, Sendable {
    case ringing, snoozed, challenge, wakeCheck, unanswered
}

/// What switching an alarm on outside the app does.
enum SwitchOn: Equatable, Sendable {
    case set, isSet
    case refused(SwitchRefusal)
}

/// Why Siri cannot press one of an alarm's buttons.
enum AnswerRefusal: Equatable, Sendable {
    case notRinging, cannotSnooze
}

/// Decides what happens to an alarm. Contains no AlarmKit calls, so every rule
/// can be tested: see CoreTests.
struct AlarmRules {
    /// How long someone has to finish the challenge, or to make progress in it.
    static let challengeTime: TimeInterval = 60
    /// How long a ring has to go unanswered before its backup rings.
    static let backupDelay: TimeInterval = 60
    /// How long after the first backup the others ring. A phone that was in use when the alarm was due
    /// locks itself after 30 seconds to 5 minutes. iOS would end the ring itself after 15.
    static let laterBackupDelays: [TimeInterval] = [120, 300, 540]
    /// How soon the alarm returns after leaving the app while it still needs an answer.
    static let returnTime: TimeInterval = 10
    /// iOS silences an unanswered alarm after 15 minutes. Until then, an alarm
    /// that has disappeared may still be waiting for its Stop action to run.
    static let unansweredAfter: TimeInterval = 20 * 60
    /// An unfinished challenge is dropped after this, so that opening the app
    /// in the afternoon does not bring back the morning's alarm.
    static let challengeExpires: TimeInterval = 2 * 3600

    var now: Date
    var calendar: Calendar = .current

    // MARK: - Buttons

    func stop(_ record: inout AlarmRecord, ring: Ring) -> [AlarmEffect] {
        let previous = startSession(&record, ring: ring)

        if record.isChecking {
            record.phase = .asking
        } else if record.challengeCount > 0 {
            record.phase = .challenge
        } else {
            return finishOrCheck(&record, log: previous.log)
        }
        return ringAgain(&record, in: Self.challengeTime) + [.silence(record.mainID)] + previous.cancel
            + previous.log + log(record, .stopped)
    }

    func snooze(_ record: inout AlarmRecord, ring: Ring) -> [AlarmEffect] {
        var updated = record
        let previous = startSession(&updated, ring: ring)
        guard updated.phase == .idle || updated.phase == .snoozed, updated.snoozesUsed < updated.plan.maxSnoozes else {
            return []
        }

        updated.snoozesUsed += 1
        updated.phase = .snoozed
        record = updated
        return ringAgain(&record, in: TimeInterval(record.plan.snoozeMinutes * 60))
            + [.silence(record.mainID)] + previous.cancel + previous.log + log(record, .snoozed)
    }

    /// Ends a snooze before it rings, as Stop would. Nothing else that counts down can be cut short:
    /// a challenge would get more time, and a wake-up check would be skipped.
    func dismissEarly(_ record: inout AlarmRecord) -> [AlarmEffect] {
        record.phase == .snoozed ? stop(&record, ring: .followUp) : []
    }

    /// When a snoozed alarm rings again. Nil if it is not counting down to that.
    func snoozedUntil(_ record: AlarmRecord) -> Date? {
        guard record.phase == .snoozed, let at = record.followUp?.at, at > now else { return nil }
        return at
    }

    // MARK: - Challenge

    /// The user made progress, so give them the full time again.
    func extendChallenge(_ record: inout AlarmRecord) -> [AlarmEffect] {
        guard record.needsAnswer else { return [] }
        forgetSoundChoiceIfTimeRanOut(&record)
        let previous = cancelPending(record)
        return ringAgain(&record, in: Self.challengeTime) + previous
    }

    /// The user switched the challenge's sound. That is not progress, or it would hold the alarm off.
    func setChallengeSound(_ record: inout AlarmRecord, isOn: Bool) -> [AlarmEffect] {
        if record.phase == .challenge, let followUp = record.followUp, followUp.at > now {
            record.soundChoice = isOn
        }
        return []
    }

    /// The alarm has rung since, so its sound is as the alarm says again.
    private func forgetSoundChoiceIfTimeRanOut(_ record: inout AlarmRecord) {
        if let followUp = record.followUp, followUp.at <= now { record.soundChoice = nil }
    }

    /// - Parameter ringing: The ring sounding right now, if any. iOS cuts its
    ///   sound when the phone is locked, but never says so.
    func leaveApp(_ record: inout AlarmRecord, ringing: Ring? = nil) -> [AlarmEffect] {
        if let ringing {
            let previous = startSession(&record, ring: ringing)
            if record.phase == .idle { record.phase = .snoozed }
            return ringAgain(&record, in: Self.returnTime, fadesIn: false) + [.silence(record.mainID)]
                + previous.cancel + previous.log
        }
        guard record.needsAnswer, let pending = record.followUp,
            pending.at > now + Self.returnTime
        else { return [] }
        let previous = cancelPending(record)
        return ringAgain(&record, in: Self.returnTime) + previous
    }

    /// - Parameter number: Which challenge, counting from 0. A second tap on the
    ///   last answer must not finish the next one as well.
    /// - Parameter details: For the log.
    func finishChallenge(_ record: inout AlarmRecord, number: Int, details: String? = nil) -> [AlarmEffect] {
        guard record.phase == .challenge, number == record.challengesDone else { return [] }
        let solved = log(record, .solved, number: number, details: details)
        record.challengesDone += 1
        return record.challengesDone < record.challengeCount
            ? extendChallenge(&record) + solved : finishOrCheck(&record, log: solved)
    }

    /// The user answered the wake-up check. Only counts once it has rung.
    func confirmAwake(_ record: inout AlarmRecord) -> [AlarmEffect] {
        switch record.phase {
        case .asking:
            return finish(&record, log: log(record, .awake))
        case .check:
            guard let followUp = record.followUp, followUp.at <= now else { return [] }
            return finish(&record, log: log(record, .awake))
        case .idle, .snoozed, .challenge, .finished:
            return []
        }
    }

    private func finishOrCheck(_ record: inout AlarmRecord, log earlier: [AlarmEffect]) -> [AlarmEffect] {
        let log = earlier + log(record, .up)
        guard record.plan.wakeCheckMinutes > 0 else { return finish(&record, log: log) }
        let previous = cancelPending(record)
        record.phase = .check
        return ringAgain(&record, in: TimeInterval(record.plan.wakeCheckMinutes * 60))
            + [.silence(record.mainID)] + previous + log
    }

    // MARK: - Silent rings

    /// How close to the next alarm the engine still rings one of its own.
    static let idleMargin: TimeInterval = 30
    /// The same while something counts down. Shorter, as an alarm returns so soon after leaving the app.
    static let countdownMargin: TimeInterval = 5

    /// Whether nothing rings or is about to, so that the engine may ring a silent alarm.
    func canRingSilently(_ records: [AlarmRecord]) -> Bool {
        records.allSatisfy { record in
            if record.phase == .finished { return true }
            guard record.phase == .idle else {
                return record.followUp.map { $0.at > now + Self.countdownMargin } ?? false
            }
            if let last = rings(of: record, until: now).last, now < last + Self.unansweredAfter { return false }
            guard let next = nextDue(record.plan, after: now) else { return true }
            return next > now + Self.idleMargin
        }
    }

    /// Sets the next ring again for the same moment, for the engine to show or hide its countdown.
    func resetCountdown(_ record: inout AlarmRecord) -> [AlarmEffect] {
        guard record.phase != .idle, record.phase != .finished, let pending = record.followUp,
            pending.at > now + 1
        else { return [] }
        let previous = cancelPending(record)
        let time = pending.at.timeIntervalSince(now)
        return ringAgain(&record, in: time, fadesIn: time > Self.returnTime) + previous
    }

    // MARK: - Setting alarms

    struct SetResult {
        var record: AlarmRecord
        var effects: [AlarmEffect]
    }

    func set(_ plan: AlarmPlan, replacing old: AlarmRecord?) -> SetResult {
        var record = AlarmRecord(plan: plan, mainID: UUID(), mainDue: nextDue(plan), loggedUntil: now)
        record.zone = calendar.timeZone.identifier
        let effects = [.scheduleMain(record.mainID, plan, firstButton(plan), plan.firstSound)] + backUpMain(&record)
        return SetResult(record: record, effects: effects + (old.map(remove) ?? []))
    }

    func remove(_ record: AlarmRecord) -> [AlarmEffect] {
        [.cancel(record.mainID)] + cancelPending(record) + logRemoval(record)
    }

    private func logRemoval(_ record: AlarmRecord) -> [AlarmEffect] {
        guard record.phase != .finished, isDone(record) else { return log(record, .switchedOff) }
        guard record.phase == .idle else { return log(record, .missed) }
        var record = record
        return logUnanswered(&record, before: now)
    }

    // MARK: - Outside the app

    /// Whether a one-time alarm is over, also if nobody answered it and the app was not opened since.
    func isDone(_ record: AlarmRecord) -> Bool {
        guard record.isOneTime else { return false }
        if record.phase == .finished { return true }
        if let followUp = record.followUp { return isUnanswered(followUp, of: record) }
        // iOS moves the alarm with the clock, so in another zone it may still be to come
        let zoneChanged = record.zone != nil && record.zone != calendar.timeZone.identifier
        return !zoneChanged && now > record.mainDue + Self.unansweredAfter
    }

    /// What switching the alarm on outside the app does. Nil is an alarm that is off.
    func switchOn(_ record: AlarmRecord?, ringing: Bool) -> SwitchOn {
        guard let record else { return .set }
        // Setting it again would forget a snooze or a challenge
        guard isDone(record) else { return .isSet }
        // iOS counts an unanswered alarm as ringing until its card is closed, long after it went quiet
        let needsAnswer = record.challengeCount > 0 || record.plan.wakeCheckMinutes > 0
        return ringing && record.phase != .finished && needsAnswer ? .refused(.unanswered) : .set
    }

    /// The alarm as Siri should see it: the book still has a one-time alarm on after it has rung.
    func asItIs(_ entry: BookEntry, record: AlarmRecord?) -> BookEntry {
        var entry = entry
        if let record, isDone(record) { entry.isOn = false }
        return entry
    }

    /// Whether Stop leads to a challenge on this ring.
    func asksForChallenge(_ record: AlarmRecord, ring: Ring) -> Bool {
        var trial = record
        _ = stop(&trial, ring: ring)
        return trial.phase == .challenge
    }

    /// Siri can snooze only what the button on a ringing alarm can.
    func snoozeRefusal(_ record: AlarmRecord, ringing: Ring?) -> AnswerRefusal? {
        guard let ringing else { return .notRinging }
        var trial = record
        return snooze(&trial, ring: ringing).isEmpty ? .cannotSnooze : nil
    }

    /// Siri can stop an alarm that rings or is snoozed. A waiting challenge cannot be stopped again,
    /// which would give it more time.
    func dismissRefusal(_ record: AlarmRecord, ringing: Bool) -> AnswerRefusal? {
        ringing || record.phase == .snoozed ? nil : .notRinging
    }

    /// What about its morning stands in the way of switching it off outside the app, which must never be
    /// a way out of that morning. Nil if nothing does.
    func switchOffRefusal(_ record: AlarmRecord, ringing: Bool) -> SwitchRefusal? {
        if ringing { return .ringing }
        switch record.phase {
        case .idle, .finished: return nil
        case .snoozed: return .snoozed
        case .challenge: return .challenge
        case .check, .asking: return .wakeCheck
        }
    }

    /// When the alarm rings, for widgets, which may be in another time zone before the app is opened.
    func widgetRings(_ record: AlarmRecord, title: String) -> [WidgetSnapshot.Ring] {
        guard record.phase != .finished else { return [] }
        var rings: [WidgetSnapshot.Ring] = []
        if record.phase == .snoozed, let followUp = record.followUp, followUp.at > now {
            rings.append(.init(title: title, at: followUp.at))
        }
        if record.isOneTime {
            let due = record.phase == .idle && changedZone(record) ? nextDue(record.plan) : record.mainDue
            if due > now { rings.append(.init(title: title, at: due, followsClock: true, isOnlyOne: true)) }
        } else {
            // Begins a day early, as a time that has passed here comes again further west
            var last = now - 86_400
            for _ in 0..<30 {
                guard let due = nextDue(record.plan, after: last) else { break }
                rings.append(.init(title: title, at: due, followsClock: true))
                last = due
            }
        }
        return rings
    }

    // MARK: - Opening the app

    struct SyncResult {
        var records: [AlarmRecord] = []
        var effects: [AlarmEffect] = []
        /// One-time alarms that are done and should be switched off.
        var finished: [String] = []
    }

    /// Bring AlarmKit in line with the enabled alarms, changing only what is
    /// wrong. Never touches an alarm that is ringing, snoozed or in a challenge.
    ///
    /// - Parameter live: The alarms AlarmKit knows about.
    func sync(plans: [AlarmPlan], records: [AlarmRecord], live: Set<UUID>, ringing: Set<UUID>) -> SyncResult {
        var result = SyncResult()
        let known = Dictionary(records.map { ($0.plan.id, $0) }, uniquingKeysWith: { _, last in last })

        for plan in plans {
            guard var record = known[plan.id], record.plan == plan else {
                let new = set(plan, replacing: known[plan.id])
                result.records.append(new.record)
                result.effects += new.effects
                continue
            }
            result.effects += restoreFollowUp(&record, live: live)
            result.effects += restoreMain(&record, live: live, ringing: ringing)
            result.effects += restoreBackup(&record, live: live)
            if record.phase == .finished { result.finished.append(plan.id) }
            result.records.append(record)
        }

        let wanted = Set(plans.map(\.id))
        for record in records where !wanted.contains(record.plan.id) {
            result.effects += remove(record)
        }

        let accountedFor = Set(
            records.flatMap { [$0.mainID, $0.followUp?.id].compactMap(\.self) + $0.backups.map(\.id) })
        for stray in live.subtracting(accountedFor).subtracting(ringing) {
            result.effects.append(.cancel(stray))
        }
        return result
    }

    private func restoreFollowUp(_ record: inout AlarmRecord, live: Set<UUID>) -> [AlarmEffect] {
        guard let followUp = record.followUp, !live.contains(followUp.id) else { return [] }
        // A backup has taken over
        if hasRingingBackup(record, live: live) { return [] }

        let previous = cancelPending(record)
        if isUnanswered(followUp, of: record) {
            let missed = log(record, .missed)
            return endSession(&record) + previous + missed
        }
        forgetSoundChoiceIfTimeRanOut(&record)
        if record.needsAnswer { return ringAgain(&record, in: Self.challengeTime) + previous }
        if followUp.at > now {
            return ringAgain(&record, in: followUp.at.timeIntervalSince(now)) + previous
        }
        return []
    }

    private func isUnanswered(_ followUp: FollowUp, of record: AlarmRecord) -> Bool {
        now > followUp.at + (record.needsAnswer ? Self.challengeExpires : Self.unansweredAfter)
    }

    private func restoreMain(
        _ record: inout AlarmRecord, live: Set<UUID>, ringing: Set<UUID>
    ) -> [AlarmEffect] {
        let moved = followZone(&record, loggedUntil: now)
        if live.contains(record.mainID) {
            // AlarmKit has moved the alarm to the new zone's clock already
            if moved, record.isOneTime, record.phase == .idle, !ringing.contains(record.mainID) {
                record.mainDue = nextDue(record.plan)
            }
            // iOS does not say that nobody answered, so look at which rings are not in the log
            return record.phase == .idle ? logUnanswered(&record, before: now - Self.unansweredAfter) : []
        }
        guard record.phase != .finished else { return [] }

        let hasRung = record.isOneTime && record.mainDue <= now
        guard hasRung else {
            record.mainID = UUID()
            record.mainDue = nextDue(record.plan)
            // It was not set, so it did not ring either
            record.loggedUntil = now
            return [.scheduleMain(record.mainID, record.plan, firstButton(record.plan), record.plan.firstSound)]
        }
        if record.phase == .idle, now > record.mainDue + Self.unansweredAfter {
            let previous = cancelPending(record)
            let log = logUnanswered(&record, before: now)
            return endSession(&record) + previous + log
        }
        return []
    }

    private func restoreBackup(_ record: inout AlarmRecord, live: Set<UUID>) -> [AlarmEffect] {
        let isComplete = record.laterBackups.count == Self.laterBackupDelays.count
        if record.backup != nil, isComplete, record.backups.allSatisfy({ live.contains($0.id) }) { return [] }
        if hasRingingBackup(record, live: live) { return [] }

        let previous = record.backups.map { AlarmEffect.cancel($0.id) }
        switch record.phase {
        case .idle:
            return record.isOneTime && record.mainDue <= now ? [] : backUpMain(&record) + previous
        case .snoozed, .challenge, .check, .asking:
            guard let followUp = record.followUp, followUp.at > now else { return [] }
            return backUp(&record, followUp) + previous
        case .finished:
            return []
        }
    }

    /// Whether one of its backups has gone off and still waits for an answer.
    private func hasRingingBackup(_ record: AlarmRecord, live: Set<UUID>) -> Bool {
        record.backups.contains { $0.at <= now && live.contains($0.id) }
    }

    // MARK: - Helpers

    /// Whether the phone is in another time zone than when the record was last brought up to date.
    private func changedZone(_ record: AlarmRecord) -> Bool {
        record.zone != nil && record.zone != calendar.timeZone.identifier
    }

    /// Notes the time zone. After a change, what was not logged before `until` stays unlogged, as
    /// which of those rings happened cannot be known. Returns whether it changed.
    @discardableResult
    private func followZone(_ record: inout AlarmRecord, loggedUntil until: Date) -> Bool {
        let moved = changedZone(record)
        record.zone = calendar.timeZone.identifier
        if moved { record.loggedUntil = max(record.loggedUntil, until) }
        return moved
    }

    /// A ring of the main alarm begins a new session: yesterday's snoozes and
    /// any leftover follow-up no longer count. Returns how to cancel what was
    /// still to come, and what to log.
    private func startSession(
        _ record: inout AlarmRecord, ring: Ring
    ) -> (cancel: [AlarmEffect], log: [AlarmEffect]) {
        let cancel = cancelPending(record)
        guard ring == .main else {
            forgetSoundChoiceIfTimeRanOut(&record)
            guard let followUp = record.followUp, followUp.at <= now else { return (cancel, []) }
            return (cancel, log(record, .rang, at: followUp.at))
        }

        let logged = logRing(&record)
        record.snoozesUsed = 0
        record.challengesDone = 0
        record.soundChoice = nil
        record.phase = .idle
        return (cancel, logged)
    }

    private func finish(_ record: inout AlarmRecord, log: [AlarmEffect]) -> [AlarmEffect] {
        let previous = cancelPending(record)
        return [.silence(record.mainID)] + previous + endSession(&record) + log
    }

    /// Leaves the alarm waiting for its next time, if it has one. Does not touch
    /// anything that may be ringing.
    private func endSession(_ record: inout AlarmRecord) -> [AlarmEffect] {
        record.phase = record.isOneTime ? .finished : .idle
        record.snoozesUsed = 0
        record.challengesDone = 0
        record.soundChoice = nil
        record.followUp = nil
        record.backup = nil
        record.laterBackups = []
        record.morning = nil
        return record.isOneTime ? [] : backUpMain(&record)
    }

    // MARK: - Log

    /// Nothing without a morning: a second press on a button that has done its work.
    private func log(
        _ record: AlarmRecord, _ kind: WakeEvent.Kind, at: Date? = nil, number: Int? = nil, details: String? = nil
    ) -> [AlarmEffect] {
        guard let morning = record.morning else { return [] }
        let at = at ?? now
        return [
            .log(
                WakeEvent(
                    morning: morning, alarmId: record.plan.id, label: record.plan.label, kind: kind, at: at,
                    utcOffsetMinutes: calendar.timeZone.secondsFromGMT(for: at) / 60, number: number, details: details))
        ]
    }

    /// The main alarm was answered, which starts a new morning.
    private func logRing(_ record: inout AlarmRecord) -> [AlarmEffect] {
        // Keeps the ring that is sounding now, and drops older ones after a change of zone
        followZone(&record, loggedUntil: now - Self.unansweredAfter)
        // None if this ring is in the log already
        guard let due = rings(of: record, until: now).last else { return [] }
        let missed = log(record, .missed) + logUnanswered(&record, before: due)
        record.morning = UUID()
        record.loggedUntil = due
        return missed + log(record, .rang, at: due)
    }

    private func logUnanswered(_ record: inout AlarmRecord, before end: Date) -> [AlarmEffect] {
        let open = record.morning
        defer { record.morning = open }
        return rings(of: record, until: end).filter { $0 < end }.flatMap { due in
            record.morning = UUID()
            record.loggedUntil = due
            return log(record, .rang, at: due) + log(record, .missed, at: due + Self.unansweredAfter)
        }
    }

    /// When the main alarm rang since the log was last written. At most the last two months.
    private func rings(of record: AlarmRecord, until end: Date) -> [Date] {
        var rings: [Date] = []
        var last = max(record.loggedUntil, end - 60 * 86_400)
        while let due = nextDue(record.plan, after: last), due <= end {
            rings.append(due)
            if record.isOneTime { break }
            last = due
        }
        return rings
    }

    private func ringAgain(
        _ record: inout AlarmRecord, in seconds: TimeInterval, fadesIn: Bool = true
    ) -> [AlarmEffect] {
        let followUp = FollowUp(id: UUID(), at: now + seconds)
        record.followUp = followUp
        // Someone who ignored the challenge needs waking, not another gentle start
        let sound = fadesIn && !record.needsAnswer ? record.plan.firstSound : record.plan.steadySound
        return [.scheduleFollowUp(followUp, record.plan, nextButton(record), sound)] + backUp(&record, followUp)
    }

    private func backUp(_ record: inout AlarmRecord, _ followUp: FollowUp) -> [AlarmEffect] {
        let delay = record.needsAnswer ? Self.backupDelay : backupDelay(record.plan)
        return setBackups(&record, for: .followUp, after: followUp.at + delay, nextButton(record)) { _ in false }
    }

    private func backUpMain(_ record: inout AlarmRecord) -> [AlarmEffect] {
        let first = nextDue(record.plan) + backupDelay(record.plan)
        let isOneTime = record.isOneTime
        return setBackups(&record, for: .main, after: first, firstButton(record.plan)) { at in
            // Just after an alarm rings, "a minute past" would mean today and not next time
            var time = calendar.dateComponents([.hour, .minute, .weekday], from: at)
            if isOneTime { time.weekday = nil }
            return calendar.nextDate(after: now, matching: time, matchingPolicy: .nextTime) == at
        }
    }

    private func setBackups(
        _ record: inout AlarmRecord, for ring: Ring, after first: Date, _ button: SecondButton,
        followsLocalTime: (Date) -> Bool
    ) -> [AlarmEffect] {
        let backups = ([0] + Self.laterBackupDelays).map { delay in
            Backup(id: UUID(), at: first + delay, ring: ring, followsLocalTime: followsLocalTime(first + delay))
        }
        record.backup = backups[0]
        record.laterBackups = Array(backups.dropFirst())
        return backups.map { .scheduleBackup($0, record.plan, button) }
    }

    /// Whole minutes, and long enough for a fade to finish first.
    private func backupDelay(_ plan: AlarmPlan) -> TimeInterval {
        Self.backupDelay + (Double(plan.fadeInSeconds) / 60).rounded(.up) * 60
    }

    private func cancelPending(_ record: AlarmRecord) -> [AlarmEffect] {
        ([record.followUp?.id].compactMap(\.self) + record.backups.map(\.id)).map(AlarmEffect.cancel)
    }

    private func firstButton(_ plan: AlarmPlan) -> SecondButton {
        if plan.maxSnoozes > 0 { return .snooze }
        return plan.hasChallenge ? .startChallenge : .none
    }

    func nextButton(_ record: AlarmRecord) -> SecondButton {
        if record.isChecking { return .wakeCheck }
        if record.phase != .challenge, record.snoozesUsed < record.plan.maxSnoozes { return .snooze }
        return record.challengeCount > 0 ? .startChallenge : .none
    }

    /// When the main alarm rings next.
    func nextRing(_ record: AlarmRecord) -> Date? { nextDue(record.plan, after: now) }

    /// When the main alarm last rang, if nobody has answered that yet.
    func unansweredRing(_ record: AlarmRecord) -> Date? { rings(of: record, until: now).last }

    private func nextDue(_ plan: AlarmPlan) -> Date { nextDue(plan, after: now) ?? now }

    private func nextDue(_ plan: AlarmPlan, after date: Date) -> Date? {
        let weekdays: [Int?] = plan.repeatDays.isEmpty ? [nil] : plan.repeatDays.map { $0 + 1 }
        return weekdays.compactMap { weekday in
            calendar.nextDate(
                after: date,
                matching: DateComponents(hour: plan.hour, minute: plan.minute, weekday: weekday),
                matchingPolicy: .nextTime)
        }.min()
    }
}
