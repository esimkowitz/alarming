import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(
    repeats: [Int] = [], challenge: Bool = false, wakeCheck: Int = 0, hour: Int = 7, minute: Int = 0
) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: hour, minute: minute, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenge ? 1 : 0, wakeCheckMinutes: wakeCheck)
}

/// When the engine may ring its silent alarm: never during a morning, or close to an alarm.
@Suite struct BeingIdle {
    @Test func withoutAlarms() {
        #expect(rules().isIdle([]))
    }

    @Test func afterAnAlarmIsStopped() {
        var once = made(plan())
        _ = rules().stop(&once, ring: .main)
        var daily = made(plan(repeats: [0, 1, 2, 3, 4, 5, 6]))
        _ = rules().stop(&daily, ring: .main)

        #expect(rules(sevenAM + 2).isIdle([once, daily]))
    }

    @Test func notWhileSnoozedOrInAChallenge() {
        var snoozed = made(plan())
        _ = rules().snooze(&snoozed, ring: .main)
        var challenged = made(plan(challenge: true))
        _ = rules().stop(&challenged, ring: .main)

        #expect(!rules(sevenAM + 2).isIdle([snoozed]))
        #expect(!rules(sevenAM + 2).isIdle([challenged]))
    }

    @Test func notUntilTheWakeUpCheckIsAnswered() {
        var record = made(plan(wakeCheck: 5))
        _ = rules().stop(&record, ring: .main)
        #expect(!rules(sevenAM + 2).isIdle([record]))

        _ = rules(sevenAM + 301).confirmAwake(&record)
        #expect(rules(sevenAM + 303).isIdle([record]))
    }

    @Test func notJustBeforeAnAlarm() {
        let record = made(plan())
        #expect(rules(sevenAM - 120).isIdle([record]))
        #expect(!rules(sevenAM - 20).isIdle([record]))
    }

    @Test func notWhileAnAlarmHasNotBeenAnswered() {
        let record = made(plan())
        #expect(!rules(sevenAM + 1).isIdle([record]))
        #expect(!rules(sevenAM + 59).isIdle([record]))
    }

    @Test func oneBusyAlarmIsEnough() {
        var snoozed = made(plan())
        _ = rules().snooze(&snoozed, ring: .main)
        #expect(!rules(sevenAM + 2).isIdle([made(plan(hour: 9)), snoozed]))
    }
}
