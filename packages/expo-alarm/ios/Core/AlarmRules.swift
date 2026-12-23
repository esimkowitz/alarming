import Foundation

/// Decides what happens to an alarm. Contains no AlarmKit calls, so every rule
/// can be tested: see CoreTests.
struct AlarmRules {
    /// How long someone has to finish the challenge, or to make progress in it.
    static let challengeTime: TimeInterval = 60
    /// How soon the alarm returns after leaving the app during a challenge.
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

        guard record.plan.hasChallenge else {
            return finish(&record, previous: previous)
        }
        record.phase = .challenge
        return ringAgain(&record, in: Self.challengeTime, replacing: previous)
            + [.silence(record.mainID)] + cancel(previous)
    }

    func snooze(_ record: inout AlarmRecord, ring: Ring) -> [AlarmEffect] {
        var updated = record
        let previous = startSession(&updated, ring: ring)
        guard updated.phase != .challenge, updated.snoozesUsed < updated.plan.maxSnoozes else { return [] }

        updated.snoozesUsed += 1
        updated.phase = .snoozed
        record = updated
        return ringAgain(&record, in: TimeInterval(record.plan.snoozeMinutes * 60), replacing: previous)
            + [.silence(record.mainID)] + cancel(previous)
    }

    // MARK: - Challenge

    /// The user made progress, so give them the full time again.
    func extendChallenge(_ record: inout AlarmRecord) -> [AlarmEffect] {
        guard record.phase == .challenge else { return [] }
        let previous = record.followUp
        return ringAgain(&record, in: Self.challengeTime, replacing: previous) + cancel(previous)
    }

    func leaveApp(_ record: inout AlarmRecord) -> [AlarmEffect] {
        guard record.phase == .challenge, let pending = record.followUp,
            pending.at > now + Self.returnTime
        else { return [] }
        return ringAgain(&record, in: Self.returnTime, replacing: pending) + cancel(pending)
    }

    /// The challenge is finished.
    func complete(_ record: inout AlarmRecord) -> [AlarmEffect] {
        finish(&record, previous: record.followUp)
    }

    // MARK: - Setting alarms

    struct SetResult {
        var record: AlarmRecord
        var effects: [AlarmEffect]
    }

    func set(_ plan: AlarmPlan, replacing old: AlarmRecord?) -> SetResult {
        let record = AlarmRecord(plan: plan, mainID: UUID(), mainDue: nextDue(plan))
        return SetResult(
            record: record,
            effects: [.scheduleMain(record.mainID, plan, firstButton(plan))] + (old.map(remove) ?? []))
    }

    func remove(_ record: AlarmRecord) -> [AlarmEffect] {
        [.cancel(record.mainID)] + cancel(record.followUp)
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
            result.effects += restoreMain(&record, live: live)
            if record.phase == .finished { result.finished.append(plan.id) }
            result.records.append(record)
        }

        let wanted = Set(plans.map(\.id))
        for record in records where !wanted.contains(record.plan.id) {
            result.effects += remove(record)
        }

        let accountedFor = Set(records.flatMap { [$0.mainID, $0.followUp?.id].compactMap(\.self) })
        for stray in live.subtracting(accountedFor).subtracting(ringing) {
            result.effects.append(.cancel(stray))
        }
        return result
    }

    private func restoreFollowUp(_ record: inout AlarmRecord, live: Set<UUID>) -> [AlarmEffect] {
        guard let followUp = record.followUp, !live.contains(followUp.id) else { return [] }

        if record.phase == .challenge {
            guard now < followUp.at + Self.challengeExpires else {
                _ = finish(&record, previous: nil)
                return []
            }
            return ringAgain(&record, in: Self.challengeTime, replacing: nil)
        }
        if followUp.at > now {
            return ringAgain(&record, in: followUp.at.timeIntervalSince(now), replacing: nil)
        }
        if now > followUp.at + Self.unansweredAfter {
            _ = finish(&record, previous: nil)
        }
        return []
    }

    private func restoreMain(_ record: inout AlarmRecord, live: Set<UUID>) -> [AlarmEffect] {
        guard !live.contains(record.mainID), record.phase != .finished else { return [] }

        let hasRung = record.isOneTime && record.mainDue <= now
        guard hasRung else {
            record.mainID = UUID()
            record.mainDue = nextDue(record.plan)
            return [.scheduleMain(record.mainID, record.plan, firstButton(record.plan))]
        }
        if record.phase == .idle, now > record.mainDue + Self.unansweredAfter {
            record.phase = .finished
        }
        return []
    }

    // MARK: - Helpers

    /// A ring of the main alarm begins a new session: yesterday's snoozes and
    /// any leftover follow-up no longer count.
    private func startSession(_ record: inout AlarmRecord, ring: Ring) -> FollowUp? {
        if ring == .main {
            record.snoozesUsed = 0
            record.phase = .idle
        }
        return record.followUp
    }

    private func finish(_ record: inout AlarmRecord, previous: FollowUp?) -> [AlarmEffect] {
        record.phase = record.isOneTime ? .finished : .idle
        record.snoozesUsed = 0
        record.followUp = nil
        return [.silence(record.mainID)] + cancel(previous)
    }

    private func ringAgain(
        _ record: inout AlarmRecord, in seconds: TimeInterval, replacing previous: FollowUp?
    ) -> [AlarmEffect] {
        let followUp = FollowUp(id: UUID(), at: now + seconds)
        record.followUp = followUp
        return [.scheduleFollowUp(followUp, record.plan, nextButton(record))]
    }

    private func cancel(_ followUp: FollowUp?) -> [AlarmEffect] {
        followUp.map { [.cancel($0.id)] } ?? []
    }

    private func firstButton(_ plan: AlarmPlan) -> SecondButton {
        if plan.maxSnoozes > 0 { return .snooze }
        return plan.hasChallenge ? .startChallenge : .none
    }

    private func nextButton(_ record: AlarmRecord) -> SecondButton {
        if record.phase != .challenge, record.snoozesUsed < record.plan.maxSnoozes { return .snooze }
        return record.plan.hasChallenge ? .startChallenge : .none
    }

    private func nextDue(_ plan: AlarmPlan) -> Date {
        let weekdays: [Int?] = plan.repeatDays.isEmpty ? [nil] : plan.repeatDays.map { $0 + 1 }
        let dates = weekdays.compactMap { weekday in
            calendar.nextDate(
                after: now,
                matching: DateComponents(hour: plan.hour, minute: plan.minute, weekday: weekday),
                matchingPolicy: .nextTime)
        }
        return dates.min() ?? now
    }
}
