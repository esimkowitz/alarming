import Foundation
import Testing
@testable import ExpoAlarmCore

/// Tuesday 22 December 2026, 07:00 UTC
private let sevenAM = Date(timeIntervalSince1970: 1_797_922_800)

private func rules(_ now: Date = sevenAM) -> AlarmRules {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return AlarmRules(now: now, calendar: calendar)
}

private func plan(repeats: [Int] = [], challenge: Bool = true, check: Int = 5) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenge ? 1 : 0, wakeCheckMinutes: check)
}

private func made(_ plan: AlarmPlan) -> AlarmRecord {
    rules(sevenAM - 36_000).set(plan, replacing: nil).record
}

/// The challenge was finished at 07:00:30, so the check rings at 07:05:30.
private func waiting(_ plan: AlarmPlan = plan()) -> AlarmRecord {
    var record = made(plan)
    _ = rules().stop(&record, ring: .main)
    _ = rules(sevenAM + 30).finishChallenge(&record, number: 0)
    return record
}

/// Stop was pressed on the check at 07:05:40.
private func asking(_ plan: AlarmPlan = plan()) -> AlarmRecord {
    var record = waiting(plan)
    _ = rules(sevenAM + 340).stop(&record, ring: .followUp)
    return record
}

private extension [AlarmEffect] {
    var nextRing: (at: Date, button: SecondButton)? {
        for case .scheduleFollowUp(let followUp, _, let button, _) in self { return (followUp.at, button) }
        return nil
    }
}

@Suite struct CheckingSomeoneIsAwake {
    @Test func finishingTheChallengeSetsTheCheck() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        let effects = rules(sevenAM + 30).finishChallenge(&record, number: 0)

        #expect(record.phase == .check)
        #expect(effects.nextRing?.at == sevenAM + 330)
        #expect(effects.nextRing?.button == .wakeCheck)
        #expect(record.backup?.at == sevenAM + 390)
    }

    @Test func stoppingAnAlarmWithoutAChallengeSetsTheCheck() {
        var record = made(plan(challenge: false))
        let effects = rules().stop(&record, ring: .main)

        #expect(record.phase == .check)
        #expect(effects.nextRing?.at == sevenAM + 300)
        #expect(effects.contains(.silence(record.mainID)))
    }

    @Test func thereIsNoCheckWhenItIsOff() {
        var record = made(plan(check: 0))
        _ = rules().stop(&record, ring: .main)
        _ = rules(sevenAM + 30).finishChallenge(&record, number: 0)

        #expect(record.phase == .finished)
    }

    /// Tapping the button twice must not skip the check.
    @Test func finishingAgainBeforeTheCheckDoesNothing() {
        var record = waiting()
        let before = record

        #expect(rules(sevenAM + 31).finishChallenge(&record, number: 0).isEmpty)
        #expect(record == before)
    }

    @Test func leavingTheAppWhileWaitingIsFine() {
        var record = waiting()
        #expect(rules(sevenAM + 60).leaveApp(&record).isEmpty)
        #expect(record.phase == .check)
    }

    @Test func stoppingTheCheckAsksTheQuestion() {
        var record = waiting()
        let effects = rules(sevenAM + 340).stop(&record, ring: .followUp)

        #expect(record.phase == .asking)
        #expect(effects.nextRing?.at == sevenAM + 400)
        #expect(effects.nextRing?.button == .wakeCheck)
    }

    @Test func notAnsweringRingsAgainEveryTime() {
        var record = asking()
        let effects = rules(sevenAM + 410).stop(&record, ring: .followUp)

        #expect(record.phase == .asking)
        #expect(effects.nextRing?.at == sevenAM + 470)
    }

    @Test func leavingTheQuestionBringsTheAlarmBackQuickly() {
        var record = asking()
        #expect(rules(sevenAM + 345).leaveApp(&record).nextRing?.at == sevenAM + 355)
        #expect(record.phase == .asking)
    }

    @Test func lockingThePhoneWhileTheCheckRingsBringsItBack() {
        var record = waiting()
        let effects = rules(sevenAM + 335).leaveApp(&record, ringing: .followUp)

        #expect(effects.nextRing?.at == sevenAM + 345)
        #expect(effects.nextRing?.button == .wakeCheck)
    }

    @Test func answeringEndsAOneTimeAlarm() {
        var record = asking()
        let pending = record.followUp!
        let effects = rules(sevenAM + 345).confirmAwake(&record)

        #expect(record.phase == .finished)
        #expect(effects.contains(.cancel(pending.id)))
    }

    @Test func answeringKeepsARepeatingAlarm() {
        var record = asking(plan(repeats: [2, 3]))
        _ = rules(sevenAM + 345).confirmAwake(&record)

        #expect(record.phase == .idle)
        #expect(record.backup?.at == sevenAM + 86_460)
    }

    /// The question is also shown when the app is opened while the check rings.
    @Test func theCheckCanBeAnsweredWhileItRings() {
        var record = waiting()
        _ = rules(sevenAM + 335).confirmAwake(&record)
        #expect(record.phase == .finished)
    }

    @Test func theCheckCannotBeSnoozed() {
        var waiting = waiting(), asking = asking()
        #expect(rules(sevenAM + 340).snooze(&waiting, ring: .followUp).isEmpty)
        #expect(rules(sevenAM + 410).snooze(&asking, ring: .followUp).isEmpty)
    }

    @Test func theNextAlarmStartsOver() {
        var record = asking(plan(repeats: [2, 3]))
        _ = rules(sevenAM + 86_400).stop(&record, ring: .main)
        #expect(record.phase == .challenge)
    }
}

@Suite struct WakeChecksWhenTheAppOpens {
    private func sync(_ record: AlarmRecord, live: Set<UUID>, at now: Date) -> AlarmRules.SyncResult {
        rules(now).sync(plans: [record.plan], records: [record], live: live, ringing: [])
    }

    @Test func aWaitingCheckIsLeftAlone() {
        let record = waiting()
        let result = sync(record, live: [record.followUp!.id, record.backup!.id], at: sevenAM + 60)

        #expect(result.effects.isEmpty)
        #expect(result.finished.isEmpty)
    }

    @Test func aLostCheckIsSetForTheSameTime() {
        let result = sync(waiting(), live: [], at: sevenAM + 60)

        #expect(result.effects.nextRing?.at == sevenAM + 330)
        #expect(result.records[0].phase == .check)
    }

    @Test func aLostQuestionRingsAgain() {
        let result = sync(asking(), live: [], at: sevenAM + 600)

        #expect(result.effects.nextRing?.at == sevenAM + 660)
        #expect(result.records[0].phase == .asking)
    }

    @Test func alarmsSavedBeforeChecksExistedHaveNone() throws {
        var saved = try JSONSerialization.jsonObject(with: JSONEncoder().encode(plan())) as! [String: Any]
        saved["wakeCheckMinutes"] = nil
        let old = try JSONDecoder().decode(AlarmPlan.self, from: JSONSerialization.data(withJSONObject: saved))
        #expect(old.wakeCheckMinutes == 0)
    }
}
