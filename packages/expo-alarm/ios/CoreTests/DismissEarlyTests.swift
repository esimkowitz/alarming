import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(challenges: Int = 0, snoozes: Int = 3, check: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: [], sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: snoozes, challengeCount: challenges, wakeCheckMinutes: check)
}

private func snoozed(_ plan: AlarmPlan) -> AlarmRecord {
    var record = made(plan)
    _ = rules().snooze(&record, ring: .main)
    return record
}

/// The button on the countdown of a snooze.
@Suite struct DismissingASnoozeEarly {
    @Test func startsTheChallengeWithItsTimeLimit() {
        var record = snoozed(plan(challenges: 1))
        _ = rules(sevenAM + 60).dismissEarly(&record)

        #expect(record.phase == .challenge)
        #expect(record.followUp?.at == sevenAM + 60 + AlarmRules.challengeTime)
    }

    @Test func asksForTheEasyOneOnceSnoozesAreUsedUp() {
        var record = snoozed(plan(snoozes: 1))
        _ = rules(sevenAM + 60).dismissEarly(&record)

        #expect(record.phase == .challenge)
    }

    @Test func endsAnAlarmThatHasNoChallenge() {
        var record = snoozed(plan())
        _ = rules(sevenAM + 60).dismissEarly(&record)

        #expect(record.phase == .finished)
    }

    @Test func stillAsksWhetherTheUserIsAwake() {
        var record = snoozed(plan(check: 5))
        _ = rules(sevenAM + 60).dismissEarly(&record)

        #expect(record.phase == .check)
    }

    /// Or pressing it would give the challenge more time.
    @Test func doesNothingToAWaitingChallenge() {
        var record = made(plan(challenges: 1))
        _ = rules().stop(&record, ring: .main)
        let before = record

        #expect(rules(sevenAM + 30).dismissEarly(&record).isEmpty)
        #expect(record == before)
    }

    @Test func doesNotSkipTheWakeUpCheck() {
        var record = made(plan(check: 5))
        _ = rules().stop(&record, ring: .main)

        #expect(rules(sevenAM + 30).dismissEarly(&record).isEmpty)
        #expect(record.phase == .check)
    }
}

/// What the app's snoozed banner lists.
@Suite struct WhenASnoozeEnds {
    @Test func isKnownWhileItCountsDown() {
        #expect(rules(sevenAM + 60).snoozedUntil(snoozed(plan())) == sevenAM + 300)
    }

    @Test func isNothingOnceItHasRung() {
        #expect(rules(sevenAM + 300).snoozedUntil(snoozed(plan())) == nil)
    }

    @Test func isNothingForAnAlarmThatIsNotSnoozed() {
        #expect(rules().snoozedUntil(made(plan())) == nil)
    }
}
