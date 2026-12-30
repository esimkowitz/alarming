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

/// When the engine may ring its silent alarm: never while one rings, or close to that.
@Suite struct SilentRings {
    @Test func withoutAlarms() {
        #expect(rules().canRingSilently([]))
    }

    @Test func afterAnAlarmIsStopped() {
        var once = made(plan())
        _ = rules().stop(&once, ring: .main)
        var daily = made(plan(repeats: [0, 1, 2, 3, 4, 5, 6]))
        _ = rules().stop(&daily, ring: .main)

        #expect(rules(sevenAM + 2).canRingSilently([once, daily]))
    }

    @Test func duringACountdownWithTimeLeft() {
        var snoozed = made(plan())
        _ = rules().snooze(&snoozed, ring: .main)
        var challenged = made(plan(challenge: true))
        _ = rules().stop(&challenged, ring: .main)
        var checked = made(plan(wakeCheck: 5))
        _ = rules().stop(&checked, ring: .main)

        #expect(rules(sevenAM + 2).canRingSilently([snoozed, challenged, checked]))
    }

    @Test func notJustBeforeACountdownEnds() {
        var record = made(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        #expect(rules(sevenAM + 50).canRingSilently([record]))
        #expect(!rules(sevenAM + 56).canRingSilently([record]))
        #expect(!rules(sevenAM + 61).canRingSilently([record]))

        // Leaving the app brings the alarm back sooner
        record = made(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        _ = rules(sevenAM + 4).leaveApp(&record)
        #expect(rules(sevenAM + 6).canRingSilently([record]))
        #expect(!rules(sevenAM + 10).canRingSilently([record]))
    }

    @Test func notJustBeforeAnAlarm() {
        let record = made(plan())
        #expect(rules(sevenAM - 120).canRingSilently([record]))
        #expect(!rules(sevenAM - 20).canRingSilently([record]))
    }

    @Test func notWhileAnAlarmHasNotBeenAnswered() {
        let record = made(plan())
        #expect(!rules(sevenAM + 1).canRingSilently([record]))
        #expect(!rules(sevenAM + 59).canRingSilently([record]))
    }

    @Test func oneBusyAlarmIsEnough() {
        #expect(!rules(sevenAM + 2).canRingSilently([made(plan(hour: 9)), made(plan())]))
    }

    @Test func aNewCountdownRingsAtTheSameMoment() throws {
        var record = made(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        _ = rules(sevenAM + 4).leaveApp(&record)
        let before = try #require(record.followUp)
        let backup = try #require(record.backup)
        let old = record.backups

        let effects = rules(sevenAM + 9).resetCountdown(&record)
        let after = try #require(record.followUp)
        #expect(after.at == before.at && after.id != before.id)
        #expect(record.backup?.at == backup.at)
        #expect(record.phase == .challenge)
        // The new ones first, so that there is always one set
        guard case .scheduleFollowUp(after, _, _, _) = effects.first else {
            Issue.record("The new countdown must come first")
            return
        }
        #expect(effects.suffix(5) == [.cancel(before.id)] + old.map { .cancel($0.id) })
    }

    @Test func noNewCountdownOnceItRingsOrIsOver() {
        var record = made(plan(challenge: true))
        #expect(rules(sevenAM - 60).resetCountdown(&record).isEmpty)
        _ = rules().stop(&record, ring: .main)
        #expect(rules(sevenAM + 60).resetCountdown(&record).isEmpty)
        _ = rules(sevenAM + 61).finishChallenge(&record, number: 0)
        #expect(rules(sevenAM + 62).resetCountdown(&record).isEmpty)
    }
}
