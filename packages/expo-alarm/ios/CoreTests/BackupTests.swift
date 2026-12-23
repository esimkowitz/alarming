import Foundation
import Testing
@testable import ExpoAlarmCore

/// Tuesday 22 December 2026, 07:00 UTC
private let sevenAM = Date(timeIntervalSince1970: 1_797_922_800)
private let day: TimeInterval = 86_400

private func rules(_ now: Date = sevenAM) -> AlarmRules {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return AlarmRules(now: now, calendar: calendar)
}

private func plan(repeats: [Int] = [], challenge: Bool = true, fadeIn: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenge ? 1 : 0, volume: 60, fadeInSeconds: fadeIn)
}

/// An alarm that was set the evening before.
private func made(_ plan: AlarmPlan) -> AlarmRecord {
    rules(sevenAM - 36_000).set(plan, replacing: nil).record
}

private extension [AlarmEffect] {
    var backup: Backup? {
        for case .scheduleBackup(let backup, _, _) in self { return backup }
        return nil
    }
}

/// iOS can cut an alarm's sound without telling the app, so every ring has a
/// second one behind it until someone answers.
@Suite struct BackingUp {
    @Test func anAlarmHasABackupAMinuteLater() {
        let result = rules(sevenAM - 36_000).set(plan(), replacing: nil)

        #expect(result.effects.backup?.at == sevenAM + 60)
        #expect(result.effects.backup?.ring == .main)
        #expect(result.record.backup == result.effects.backup)
    }

    @Test func theBackupWaitsForTheFadeToFinish() {
        #expect(made(plan(fadeIn: 30)).backup?.at == sevenAM + 120)
        #expect(made(plan(fadeIn: 120)).backup?.at == sevenAM + 180)
    }

    @Test func theBackupMovesWithTheTimeZone() {
        #expect(made(plan()).backup?.followsLocalTime == true)
        #expect(made(plan(repeats: [2])).backup?.followsLocalTime == true)
    }

    /// "7:01 on a Tuesday" would come half a minute from now, not next week.
    @Test func aBackupThatWouldRingTooSoonUsesAnExactDate() {
        let backup = rules(sevenAM + 30).set(plan(repeats: [2]), replacing: nil).record.backup

        #expect(backup?.at == sevenAM + 7 * day + 60)
        #expect(backup?.followsLocalTime == false)
    }

    @Test func stoppingReplacesTheBackupWithOneForTheReRing() {
        var record = made(plan())
        let old = record.backup!
        let effects = rules().stop(&record, ring: .main)

        #expect(effects.contains(.cancel(old.id)))
        #expect(record.backup?.at == sevenAM + 120)
        #expect(record.backup?.ring == .followUp)
        #expect(record.backup?.followsLocalTime == false)
    }

    @Test func snoozingMovesTheBackupBehindTheSnooze() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)

        #expect(record.backup?.at == sevenAM + 360)
    }

    @Test func leavingAChallengeStillHasABackup() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        _ = rules(sevenAM + 5).leaveApp(&record)

        #expect(record.followUp?.at == sevenAM + 15)
        #expect(record.backup?.at == sevenAM + 75)
    }

    @Test func finishingAOneTimeAlarmLeavesNoBackup() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        let pending = record.backup!
        let effects = rules(sevenAM + 20).finishChallenge(&record, number: 0)

        #expect(effects.contains(.cancel(pending.id)))
        #expect(effects.backup == nil)
        #expect(record.backup == nil)
    }

    @Test func finishingARepeatingAlarmBacksUpTheNextOne() {
        var record = made(plan(repeats: [2, 3]))
        _ = rules().stop(&record, ring: .main)
        let effects = rules(sevenAM + 20).finishChallenge(&record, number: 0)

        #expect(effects.backup?.at == sevenAM + day + 60)
        #expect(record.backup?.ring == .main)
    }

    /// Stop must work even if a new backup cannot be set.
    @Test func finishingSilencesTheAlarmBeforeAnythingElse() {
        var record = made(plan(repeats: [2, 3], challenge: false))
        #expect(rules().stop(&record, ring: .main).first == .silence(record.mainID))
    }

    @Test func changingOrDeletingAnAlarmCancelsItsBackup() {
        let old = made(plan())
        #expect(rules().remove(old).contains(.cancel(old.backup!.id)))
        #expect(rules().set(plan(), replacing: old).effects.contains(.cancel(old.backup!.id)))
    }
}

@Suite struct BackupsWhenTheAppOpens {
    private func live(_ record: AlarmRecord) -> Set<UUID> {
        Set([record.mainID, record.followUp?.id, record.backup?.id].compactMap(\.self))
    }

    @Test func nothingChangesWhenAllIsWell() {
        let record = made(plan(repeats: [2]))
        let result = rules(sevenAM - 60).sync(
            plans: [record.plan], records: [record], live: live(record), ringing: [])

        #expect(result.effects.isEmpty)
        #expect(result.records == [record])
    }

    /// Also how alarms from before backups existed get one.
    @Test func aMissingBackupIsSetAgain() {
        var record = made(plan(repeats: [2]))
        record.backup = nil
        let result = rules(sevenAM - 60).sync(
            plans: [record.plan], records: [record], live: live(record), ringing: [])

        #expect(result.effects.backup?.at == sevenAM + 60)
        #expect(result.records[0].backup == result.effects.backup)
    }

    @Test func anAlarmThatHasRungGetsNoNewBackup() {
        var record = made(plan())
        record.backup = nil
        let result = rules(sevenAM + 30).sync(
            plans: [record.plan], records: [record], live: [record.mainID], ringing: [record.mainID])

        #expect(result.effects.isEmpty)
    }

    @Test func aRingingBackupIsLeftAlone() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        let backup = record.backup!
        let result = rules(sevenAM + 125).sync(
            plans: [record.plan], records: [record], live: [backup.id], ringing: [backup.id])

        #expect(result.effects.isEmpty)
        #expect(result.records == [record])
    }

    @Test func anExpiredChallengeTakesItsBackupWithIt() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        let result = rules(sevenAM + 3 * 3600).sync(
            plans: [record.plan], records: [record], live: [], ringing: [])

        #expect(result.finished == ["a"])
        #expect(result.records[0].backup == nil)
    }

    @Test func alarmsSavedBeforeBackupsExistedStillLoad() throws {
        var saved = try JSONSerialization.jsonObject(with: JSONEncoder().encode(made(plan()))) as! [String: Any]
        saved["backup"] = nil
        let record = try JSONDecoder().decode(AlarmRecord.self, from: JSONSerialization.data(withJSONObject: saved))

        #expect(record.backup == nil)
        #expect(record.plan == plan())
    }
}
