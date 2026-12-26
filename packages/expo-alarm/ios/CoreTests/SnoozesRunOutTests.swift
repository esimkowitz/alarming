import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(maxSnoozes: Int = 2, challenges: Int = 0, wakeCheck: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: [1, 2, 3], sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: maxSnoozes, challengeCount: challenges, wakeCheckMinutes: wakeCheck)
}

/// Snoozes an alarm as often as it allows, and returns what the last snooze set up.
private func useUpSnoozes(_ record: inout AlarmRecord) -> [AlarmEffect] {
    var effects = rules().snooze(&record, ring: .main)
    while record.snoozesUsed < record.plan.maxSnoozes {
        effects = rules(record.followUp!.at).snooze(&record, ring: .followUp)
    }
    return effects
}

@Suite struct SnoozesRunOut {
    @Test func stopStillEndsTheAlarmWhileASnoozeIsLeft() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        _ = rules(sevenAM + 300).stop(&record, ring: .followUp)

        #expect(record.phase == .idle)
    }

    @Test func theRingAfterTheLastSnoozeOffersAChallengeInPlaceOfSnooze() {
        var record = made(plan())
        let effects = useUpSnoozes(&record)

        #expect(effects.secondButton == .startChallenge)
    }

    @Test func thenStopAsksForAChallenge() {
        var record = made(plan())
        _ = useUpSnoozes(&record)
        let effects = rules(record.followUp!.at).stop(&record, ring: .followUp)

        #expect(record.phase == .challenge)
        #expect(effects.secondButton == .startChallenge)
    }

    /// So that the button can say so before it is pressed.
    @Test func whatStopAsksForIsKnownBefore() {
        #expect(rules().asksForChallenge(made(plan(challenges: 1)), ring: .main))
        #expect(!rules().asksForChallenge(made(plan()), ring: .main))
        #expect(!rules().asksForChallenge(made(plan(maxSnoozes: 0)), ring: .main))

        var record = made(plan())
        _ = useUpSnoozes(&record)
        let ring = record.followUp!.at
        #expect(rules(ring).asksForChallenge(record, ring: .followUp))
        // The next morning starts with all of its snoozes
        #expect(!rules(sevenAM + 24 * 3600).asksForChallenge(record, ring: .main))
    }

    @Test func oneChallengeEndsIt() {
        var record = made(plan())
        _ = useUpSnoozes(&record)
        let ring = record.followUp!.at
        _ = rules(ring).stop(&record, ring: .followUp)
        _ = rules(ring + 5).finishChallenge(&record, number: 0)

        #expect(record.phase == .idle)
        #expect(record.snoozesUsed == 0)
    }

    @Test func theNextDayStartsWithoutOne() {
        var record = made(plan())
        _ = useUpSnoozes(&record)
        _ = rules(sevenAM + 86_400).stop(&record, ring: .main)

        #expect(record.phase == .idle)
    }

    @Test func anAlarmWithSnoozeOffHasNone() {
        var record = made(plan(maxSnoozes: 0))
        _ = rules().stop(&record, ring: .main)

        #expect(record.phase == .idle)
    }

    @Test func anAlarmWithChallengesKeepsItsOwn() {
        var record = made(plan(challenges: 2))
        _ = useUpSnoozes(&record)

        #expect(record.challengeCount == 2)
    }

    @Test func theWakeCheckComesAfterTheChallenge() {
        var record = made(plan(wakeCheck: 5))
        _ = useUpSnoozes(&record)
        let ring = record.followUp!.at
        _ = rules(ring).stop(&record, ring: .followUp)
        _ = rules(ring + 5).finishChallenge(&record, number: 0)

        #expect(record.phase == .check)
    }
}
