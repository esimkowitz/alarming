import Foundation
import Testing

@testable import ExpoAlarmCore

private let day: TimeInterval = 86_400

private func plan(repeats: [Int] = [], challenges: Int = 0, check: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenges, wakeCheckMinutes: check)
}

private let everyDay = [0, 1, 2, 3, 4, 5, 6]

extension [AlarmEffect] {
    fileprivate var log: [WakeEvent] {
        compactMap { if case .log(let event) = $0 { event } else { nil } }
    }

    fileprivate var kinds: [WakeEvent.Kind] { log.map(\.kind) }
}

@Suite struct WritingDownAMorning {
    @Test func stoppingLogsTheRingAtItsOwnTimeAndGettingUp() {
        var record = made(plan())
        let log = rules(sevenAM + 20).stop(&record, ring: .main).log

        #expect(log.map(\.kind) == [.rang, .up])
        #expect(log.map(\.at) == [sevenAM, sevenAM + 20])
        #expect(log.allSatisfy { $0.alarmId == "a" && $0.label == "Work" })
        #expect(Set(log.map(\.morning)).count == 1)
    }

    @Test func aRepeatingAlarmLogsTodaysTime() {
        var record = made(plan(repeats: everyDay))
        _ = rules(sevenAM + 20).stop(&record, ring: .main)
        let log = rules(sevenAM + day + 20).stop(&record, ring: .main).log

        #expect(log.first?.at == sevenAM + day)
    }

    @Test func eachDayIsAMorningOfItsOwn() {
        var record = made(plan(repeats: everyDay))
        let first = rules(sevenAM + 20).stop(&record, ring: .main).log
        let second = rules(sevenAM + day + 20).stop(&record, ring: .main).log

        #expect(first[0].morning != second[0].morning)
        #expect(second.map(\.kind) == [.rang, .up])
    }

    @Test func aSnoozeAndItsRingBelongToTheSameMorning() {
        var record = made(plan())
        let first = rules(sevenAM + 20).snooze(&record, ring: .main).log
        let second = rules(sevenAM + 330).stop(&record, ring: .followUp).log

        #expect(first.map(\.kind) == [.rang, .snoozed])
        #expect(second.map(\.kind) == [.rang, .up])
        #expect(second[0].at == sevenAM + 320)
        #expect(Set((first + second).map(\.morning)).count == 1)
    }

    @Test func aRefusedSnoozeIsNotLogged() {
        var record = made(plan())
        for number in 0..<3 {
            _ = rules(sevenAM + Double(number * 310)).snooze(&record, ring: number == 0 ? .main : .followUp)
        }
        #expect(rules(sevenAM + 930).snooze(&record, ring: .followUp).isEmpty)
    }

    @Test func challengesAreLoggedByNumber() {
        var record = made(plan(challenges: 2))
        #expect(rules().stop(&record, ring: .main).kinds == [.rang, .stopped])

        let first = rules(sevenAM + 30).finishChallenge(&record, number: 0, details: "two mistakes").log
        #expect(first.map(\.kind) == [.solved])
        #expect(first.map(\.details) == ["two mistakes"])
        #expect(first[0].number == 0)

        let second = rules(sevenAM + 50).finishChallenge(&record, number: 1).log
        #expect(second.map(\.kind) == [.solved, .up])
        #expect(second.map(\.details) == [nil, nil])
        #expect(second[0].number == 1)
    }

    @Test func theWakeUpCheckIsLoggedAfterGettingUp() {
        var record = made(plan(check: 5))
        #expect(rules().stop(&record, ring: .main).kinds == [.rang, .up])
        #expect(rules(sevenAM + 310).stop(&record, ring: .followUp).kinds == [.rang, .stopped])
        #expect(rules(sevenAM + 315).confirmAwake(&record).kinds == [.awake])
    }

    /// Logging must never hold up the next ring or silencing this one.
    @Test func theLogComesAfterEverythingElse() {
        var record = made(plan(challenges: 1))
        let effects = rules().stop(&record, ring: .main)
        let first = effects.firstIndex { if case .log = $0 { true } else { false } }!

        #expect(effects[first...].allSatisfy { if case .log = $0 { true } else { false } })
    }

    @Test func pressingStopTwiceLogsOneRing() {
        var record = made(plan(repeats: everyDay))
        let first = rules(sevenAM + 20).stop(&record, ring: .main).log
        let second = rules(sevenAM + 21).stop(&record, ring: .main).log

        #expect(!second.map(\.kind).contains(.rang))
        #expect(second.allSatisfy { $0.morning == first[0].morning })
    }
}

@Suite struct WritingDownGivingIn {
    private func sync(_ record: AlarmRecord, live: Set<UUID>, at now: Date) -> AlarmRules.SyncResult {
        rules(now).sync(plans: [record.plan], records: [record], live: live, ringing: [])
    }

    private func live(_ record: AlarmRecord) -> Set<UUID> {
        Set([record.mainID, record.followUp?.id, record.backup?.id].compactMap(\.self))
    }

    @Test func aOneTimeAlarmNobodyAnswered() {
        let log = sync(made(plan()), live: [], at: sevenAM + 3600).effects.log
        #expect(log.map(\.kind) == [.rang, .missed])
        #expect(log[0].at == sevenAM)
    }

    /// iOS keeps a repeating alarm and says nothing about it.
    @Test func aRepeatingAlarmNobodyAnsweredForTwoDays() {
        let record = made(plan(repeats: everyDay))
        let result = sync(record, live: live(record), at: sevenAM + day + 3600)

        #expect(result.effects.kinds == [.rang, .missed, .rang, .missed])
        #expect(result.effects.log.filter { $0.kind == .rang }.map(\.at) == [sevenAM, sevenAM + day])
        #expect(Set(result.effects.log.map(\.morning)).count == 2)
    }

    @Test func missedDaysAreLoggedOnce() {
        let record = made(plan(repeats: everyDay))
        let once = sync(record, live: live(record), at: sevenAM + 3600).records[0]
        #expect(sync(once, live: live(once), at: sevenAM + 7200).effects.log.isEmpty)
    }

    @Test func anAnsweredDayIsNotMissed() {
        var record = made(plan(repeats: everyDay))
        _ = rules(sevenAM + 20).stop(&record, ring: .main)
        #expect(sync(record, live: live(record), at: sevenAM + 3600).effects.log.isEmpty)
    }

    @Test func anAlarmThatMayStillRingIsNotMissed() {
        let record = made(plan(repeats: everyDay))
        #expect(sync(record, live: live(record), at: sevenAM + 300).effects.log.isEmpty)
    }

    /// Alarms were not allowed, so it never rang.
    @Test func anAlarmThatIOSLostIsNotMissed() {
        let record = made(plan(repeats: everyDay))
        let result = sync(record, live: [], at: sevenAM + 3600)
        #expect(result.effects.log.isEmpty)
        #expect(sync(result.records[0], live: live(result.records[0]), at: sevenAM + 7200).effects.log.isEmpty)
    }

    @Test func missedDaysAreFoundWhenTheNextOneIsAnswered() {
        var record = made(plan(repeats: everyDay))
        let log = rules(sevenAM + day + 20).stop(&record, ring: .main).log
        #expect(log.map(\.kind) == [.rang, .missed, .rang, .up])
    }

    @Test func aSnoozeNobodyCameBackFrom() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        let morning = record.morning
        let log = sync(record, live: [], at: sevenAM + 7200).effects.log

        #expect(log.map(\.kind) == [.missed])
        #expect(log[0].morning == morning)
    }

    @Test func aChallengeLeftUntilTheNextDay() {
        var record = made(plan(repeats: everyDay, challenges: 1))
        _ = rules().stop(&record, ring: .main)
        let morning = record.morning
        let log = rules(sevenAM + day + 5).stop(&record, ring: .main).log

        #expect(log.map(\.kind) == [.missed, .rang, .stopped])
        #expect(log[0].morning == morning)
        #expect(log[1].morning != morning)
    }

    @Test func switchingAnAlarmOffWhileItIsSnoozed() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(rules(sevenAM + 60).remove(record).kinds == [.switchedOff])
    }

    @Test func switchingOffAnAlarmThatIsOnlySet() {
        #expect(rules(sevenAM - 60).remove(made(plan())).log.isEmpty)
    }

    @Test func recordsSavedBeforeTheLogExisted() throws {
        var saved =
            try JSONSerialization.jsonObject(
                with: JSONEncoder().encode(made(plan(repeats: everyDay)))) as! [String: Any]
        saved["morning"] = nil
        saved["loggedUntil"] = nil
        let old = try JSONDecoder().decode(AlarmRecord.self, from: JSONSerialization.data(withJSONObject: saved))
        #expect(old.morning == nil)
        #expect(abs(old.loggedUntil.timeIntervalSinceNow) < 60)
    }
}

/// Setting a one-time alarm again, or switching it off, before the app has seen that nobody answered.
@Suite struct WhatNobodyAnsweredBeforeAnAlarmGoes {
    private let later: TimeInterval = 3600

    @Test func isLogged() {
        let result = rules(sevenAM + later).set(plan(), replacing: made(plan()))
        #expect(result.effects.kinds == [.rang, .missed])
        #expect(result.record.mainDue == sevenAM + day)
    }

    @Test func isLoggedOnce() {
        var record = made(plan())
        _ = rules(sevenAM + 20).stop(&record, ring: .main)
        #expect(rules(sevenAM + 2 * day).remove(record).kinds.isEmpty)
    }

    @Test func isMissedAndNotSwitchedOffAfterASnooze() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(rules(sevenAM + later).remove(record).kinds == [.missed])
    }

    /// Which of the old zone's rings happened cannot be known.
    @Test func isLeftOutAfterAChangeOfZone() {
        var record = made(plan())
        record.zone = "Asia/Tokyo"
        #expect(rules(sevenAM + later).remove(record).kinds.isEmpty)
    }
}
