import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(sound: Bool = true, challenges: Int = 1, repeats: [Int] = []) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenges, volume: 60, soundInChallenge: sound)
}

/// Stop was pressed at seven, so the alarm rings again a minute later.
private func started(_ plan: AlarmPlan = plan()) -> AlarmRecord {
    var record = made(plan)
    _ = rules().stop(&record, ring: .main)
    return record
}

private func switched(_ isOn: Bool, at now: Date = sevenAM + 5, _ record: AlarmRecord = started()) -> AlarmRecord {
    var record = record
    _ = rules(now).setChallengeSound(&record, isOn: isOn)
    return record
}

@Suite struct SwitchingTheChallengeSound {
    @Test func followsTheAlarmUntilSwitched() {
        #expect(started(plan(sound: true)).soundsInChallenge)
        #expect(!started(plan(sound: false)).soundsInChallenge)
    }

    @Test func goesBothWays() {
        #expect(!switched(false).soundsInChallenge)
        #expect(switched(true, started(plan(sound: false))).soundsInChallenge)
    }

    /// Or switching it now and then would hold the alarm off.
    @Test func doesNotCountAsProgress() {
        var record = started()
        let effects = rules(sevenAM + 50).setChallengeSound(&record, isOn: false)

        #expect(effects.isEmpty)
        #expect(record.followUp?.at == sevenAM + 60)
    }

    @Test func lastsThroughProgressAndTheNextChallenge() {
        var record = switched(false, started(plan(challenges: 2)))
        _ = rules(sevenAM + 20).extendChallenge(&record)
        _ = rules(sevenAM + 30).finishChallenge(&record, number: 0)

        #expect(!record.soundsInChallenge)
    }

    @Test func lastsThroughLeavingTheAppBriefly() {
        var record = switched(false)
        _ = rules(sevenAM + 10).leaveApp(&record)
        _ = rules(sevenAM + 15).extendChallenge(&record)

        #expect(!record.soundsInChallenge)
    }

    @Test func endsWhenTheAlarmRingsAgain() {
        var record = switched(false)
        _ = rules(sevenAM + 70).stop(&record, ring: .followUp)

        #expect(record.phase == .challenge)
        #expect(record.soundsInChallenge)
    }

    /// iOS does not say that it rang, and after 15 minutes it falls silent by itself.
    @Test func endsWhenTheTimeRanOutWithoutStop() {
        var record = switched(false)
        _ = rules(sevenAM + 1000).extendChallenge(&record)

        #expect(record.soundsInChallenge)
    }

    @Test func endsWhenASyncFindsThatTheTimeRanOut() {
        let record = switched(false)
        let result = rules(sevenAM + 1000).sync(plans: [plan()], records: [record], live: [], ringing: [])

        #expect(result.records.first?.soundsInChallenge == true)
    }

    @Test func isNotCarriedToTheNextMorning() {
        var record = switched(false, started(plan(repeats: [0, 1, 2, 3, 4, 5, 6])))
        _ = rules(sevenAM + 20).finishChallenge(&record, number: 0)
        _ = rules(sevenAM + 86_400).stop(&record, ring: .main)

        #expect(record.soundsInChallenge)
    }

    @Test func onlyWorksWhileAChallengeWaits() {
        #expect(switched(false, made(plan())).soundsInChallenge)
        // Its time has run out, so it rings
        #expect(switched(false, at: sevenAM + 61).soundsInChallenge)
    }

    @Test func survivesTheAppBeingEnded() throws {
        let record = switched(false)
        let loaded = try JSONDecoder().decode(AlarmRecord.self, from: JSONEncoder().encode(record))

        #expect(loaded == record)
    }
}
