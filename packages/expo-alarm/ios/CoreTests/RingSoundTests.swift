import Foundation
import Testing

@testable import ExpoAlarmCore

@Suite struct ChoosingASound {
    private func plan(volume: Int = 60, fadeIn: Int = 30, challenge: Bool = true) -> AlarmPlan {
        AlarmPlan(
            id: "a", label: "Work", hour: 7, minute: 0, repeatDays: [], sound: "bell.wav",
            snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenge ? 1 : 0, volume: volume, fadeInSeconds: fadeIn)
    }

    @Test func aNewAlarmFadesIn() {
        let result = AlarmRules(now: .now).set(plan(), replacing: nil)
        #expect(result.effects.sound == RingSound(source: "bell.wav", volume: 60, fadeInSeconds: 30))
    }

    @Test func aSnoozedAlarmFadesInAgain() {
        var record = AlarmRules(now: .now).set(plan(), replacing: nil).record
        let effects = AlarmRules(now: .now).snooze(&record, ring: .main)
        #expect(effects.sound?.fadeInSeconds == 30)
    }

    @Test func anIgnoredChallengeRingsAtFullLevelStraightAway() {
        var record = AlarmRules(now: .now).set(plan(), replacing: nil).record
        let effects = AlarmRules(now: .now).stop(&record, ring: .main)
        #expect(effects.sound == RingSound(source: "bell.wav", volume: 60, fadeInSeconds: 0))
    }

    @Test func fullVolumeWithoutAFadeUsesTheOriginalFile() {
        #expect(RingSound(source: "bell.wav", volume: 100, fadeInSeconds: 0).isOriginal)
        #expect(!RingSound(source: "bell.wav", volume: 95, fadeInSeconds: 0).isOriginal)
        #expect(!RingSound(source: "bell.wav", volume: 100, fadeInSeconds: 10).isOriginal)
    }

    @Test func everySettingGivesItsOwnFileName() {
        let names = [(60, 0), (65, 0), (60, 10), (60, 30)].map {
            RingSound(source: "bell.wav", volume: $0.0, fadeInSeconds: $0.1).fileName
        }
        #expect(Set(names).count == names.count)
        #expect(RingSound(source: "sony.wav", volume: 60, fadeInSeconds: 0).fileName != names[0])
    }

    @Test func theVolumeCanNeverBeSilent() {
        #expect(plan(volume: 0).steadySound.volume == RingSound.quietest)
        #expect(plan(volume: 300).steadySound.volume == 100)
    }

    @Test func aFadeRisesToTheChosenLevelAndStaysThere() {
        let sound = RingSound(source: "bell.wav", volume: 60, fadeInSeconds: 10)
        let steady = RingSound(source: "bell.wav", volume: 60, fadeInSeconds: 0).gain(at: 0)
        let gains = stride(from: 0.0, through: 20, by: 1).map(sound.gain(at:))
        #expect(gains[0] > 0 && gains[0] < steady / 10)
        #expect(zip(gains, gains.dropFirst()).allSatisfy { $0 <= $1 })
        #expect(gains[10] == steady && gains[20] == steady)
    }

    /// An app update must not forget the alarms that are already set.
    @Test func alarmsSavedBeforeVolumeExistedStillLoad() throws {
        let saved = """
            {"id":"a","label":"Work","hour":7,"minute":0,"repeatDays":[1],"sound":"bell.wav",
             "snoozeMinutes":5,"maxSnoozes":3,"hasChallenge":true}
            """
        let plan = try JSONDecoder().decode(AlarmPlan.self, from: Data(saved.utf8))
        #expect(plan.volume == 100)
        #expect(plan.fadeInSeconds == 0)
        #expect(!plan.soundInChallenge)
        #expect(plan.repeatDays == [1])
    }
}
