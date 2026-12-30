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

    /// Not again for a ring that is sounding now, but for its backups.
    @Test func ringsThatHaveBegunAreLeftOut() {
        let record = made(plan())
        #expect(rules(sevenAM + 61).notices([record]).map(\.at) == [185, 365, 605].map { sevenAM + $0 })
    }

    @Test func theSoonestComeFirstWhenThereAreTooMany() {
        let records = (0..<20).map { made(plan(hour: $0)) }
        let notices = rules(sevenAM - 36_000).notices(records)

        #expect(notices.count == AlarmRules.mostNotices)
        #expect(notices.map(\.at) == notices.map(\.at).sorted())
    }
}
