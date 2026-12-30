import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(repeats: [Int] = [], challenge: Bool = false, check: Int = 0, hour: Int = 7) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: hour, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenge ? 1 : 0, wakeCheckMinutes: check)
}

/// iOS may keep an alarm silent on a phone that is in use, and does not say so.
@Suite struct RingNotices {
    @Test func everyRingHasOneAFewSecondsLater() {
        let record = made(plan())
        let notices = rules(sevenAM - 3600).notices([record])

        #expect(notices.map(\.at) == [5, 65, 185, 365, 605].map { sevenAM + $0 })
        #expect(notices.map(\.id) == [record.mainID] + record.backups.map(\.id))
        #expect(notices.allSatisfy { $0.title == "Work" && $0.followsClock })
    }

    @Test func aSnoozeMovesThem() {
        var record = made(plan())
        _ = rules(sevenAM + 2).snooze(&record, ring: .main)
        let notices = rules(sevenAM + 2).notices([record])

        #expect(notices.first?.id == record.followUp?.id)
        #expect(notices.first?.at == sevenAM + 307)
        #expect(notices.allSatisfy { !$0.followsClock })
    }

    /// Answered before the first one came.
    @Test func stoppingLeavesNoneForAOneTimeAlarm() {
        var record = made(plan())
        _ = rules(sevenAM + 2).stop(&record, ring: .main)

        #expect(rules(sevenAM + 2).notices([record]).isEmpty)
    }

    @Test func stoppingLeavesThoseOfTheNextTime() {
        var record = made(plan(repeats: [2, 3]))
        _ = rules(sevenAM + 2).stop(&record, ring: .main)

        #expect(rules(sevenAM + 2).notices([record]).first?.at == sevenAM + 86_405)
    }

    @Test func anUnfinishedChallengeKeepsThem() {
        var record = made(plan(challenge: true))
        _ = rules(sevenAM + 2).stop(&record, ring: .main)

        #expect(rules(sevenAM + 2).notices([record]).first?.at == sevenAM + 67)
    }

    @Test func theWakeUpCheckAsksItsOwnQuestion() {
        var record = made(plan(repeats: [2, 3], check: 5))
        _ = rules(sevenAM).stop(&record, ring: .main)
        let notices = rules(sevenAM).notices([record])

        #expect(notices.prefix(5).allSatisfy { $0.title == "Still up?" })
        #expect(notices.last?.title == "Work")
    }

    /// iOS wakes the app as an alarm goes off, which looks at the notices again before the first has come.
    @Test(arguments: [[], [2, 3]]) func aRingThatHasJustBegunKeepsIts(repeats: [Int]) {
        let record = made(plan(repeats: repeats))
        let before = rules(sevenAM - 60).notices([record])

        #expect(rules(sevenAM + 0.1).notices([record]) == before)
        #expect(rules(sevenAM + 60.1).notices([record]).contains { $0.at == sevenAM + 65 })
    }

    @Test func aSnoozeThatHasJustRunOutKeepsIts() {
        var record = made(plan())
        _ = rules(sevenAM).snooze(&record, ring: .main)
        #expect(rules(sevenAM + 300.1).notices([record]).first?.id == record.followUp?.id)
    }

    /// Once it has been shown, there is only what comes next.
    @Test func ringsLongUnderWayAreLeftOut() {
        #expect(
            rules(sevenAM + 66).notices([made(plan())]).map(\.at) == [185, 365, 605].map { sevenAM + $0 })
        #expect(
            rules(sevenAM + 700).notices([made(plan(repeats: [2, 3]))]).first?.at == sevenAM + 86_405)
    }

    @Test func theSoonestComeFirstWhenThereAreTooMany() {
        let records = (0..<20).map { made(plan(hour: $0)) }
        let notices = rules(sevenAM - 36_000).notices(records)

        #expect(notices.count == AlarmRules.mostNotices)
        #expect(notices.map(\.at) == notices.map(\.at).sorted())
    }
}
