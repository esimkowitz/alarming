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

private func plan(
    repeats: [Int] = [], maxSnoozes: Int = 3, challenge: Bool = false, hour: Int = 7, fadeIn: Int = 0
) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: hour, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: maxSnoozes, challengeCount: challenge ? 1 : 0, volume: 60, fadeInSeconds: fadeIn)
}

/// An alarm that was set the day before and is now ringing.
private func ringing(_ plan: AlarmPlan) -> AlarmRecord {
    rules(sevenAM - 36_000).set(plan, replacing: nil).record
}

extension [AlarmEffect] {
    var followUp: FollowUp? {
        for case .scheduleFollowUp(let followUp, _, _, _) in self { return followUp }
        return nil
    }
    var secondButton: SecondButton? {
        for case .scheduleFollowUp(_, _, let button, _) in self { return button }
        return nil
    }
    var sound: RingSound? {
        for effect in self {
            switch effect {
            case .scheduleMain(_, _, _, let sound), .scheduleFollowUp(_, _, _, let sound): return sound
            default: continue
            }
        }
        return nil
    }
    func index(where match: (AlarmEffect) -> Bool) -> Int? { firstIndex(where: match) }
}

@Suite struct Stopping {
    @Test func withoutAChallengeEndsTheAlarm() {
        var record = ringing(plan())
        let effects = rules().stop(&record, ring: .main)

        #expect(record.phase == .finished)
        #expect(effects.followUp == nil)
        #expect(effects.contains(.silence(record.mainID)))
    }

    @Test func aRepeatingAlarmKeepsItsSchedule() {
        var record = ringing(plan(repeats: [1, 2, 3]))
        let effects = rules().stop(&record, ring: .main)

        #expect(record.phase == .idle)
        #expect(!effects.contains(.cancel(record.mainID)))
    }

    @Test func withAChallengeRingsAgainIn60Seconds() {
        var record = ringing(plan(challenge: true))
        let effects = rules().stop(&record, ring: .main)

        #expect(record.phase == .challenge)
        #expect(effects.followUp?.at == sevenAM + 60)
        #expect(record.followUp == effects.followUp)
    }

    @Test func setsTheNextRingBeforeSilencingThisOne() throws {
        var record = ringing(plan(challenge: true))
        let effects = rules().stop(&record, ring: .main)

        let scheduled = try #require(effects.index { if case .scheduleFollowUp = $0 { true } else { false } })
        let silenced = try #require(effects.index { if case .silence = $0 { true } else { false } })
        #expect(scheduled < silenced)
    }

    @Test func aChallengeReRingOffersNoSnooze() {
        var record = ringing(plan(maxSnoozes: 3, challenge: true))
        let effects = rules().stop(&record, ring: .main)

        #expect(effects.secondButton == .startChallenge)
    }

    @Test func aReRingStartsTheChallengeAgain() {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        let first = record.followUp
        let effects = rules(sevenAM + 65).stop(&record, ring: .followUp)

        #expect(record.phase == .challenge)
        #expect(effects.followUp?.at == sevenAM + 125)
        #expect(effects.contains(.cancel(first!.id)))
    }
}

@Suite struct Snoozing {
    @Test func usesTheAlarmsOwnDuration() {
        var record = ringing(plan())
        let effects = rules().snooze(&record, ring: .main)

        #expect(record.phase == .snoozed)
        #expect(effects.followUp?.at == sevenAM + 300)
    }

    @Test func stopsOfferingSnoozeAtTheLimit() {
        var record = ringing(plan(maxSnoozes: 2))

        #expect(rules().snooze(&record, ring: .main).secondButton == .snooze)
        #expect(rules().snooze(&record, ring: .followUp).secondButton == SecondButton.none)
    }

    @Test func atTheLimitOffersTheChallengeInstead() {
        var record = ringing(plan(maxSnoozes: 1, challenge: true))

        #expect(rules().snooze(&record, ring: .main).secondButton == .startChallenge)
    }

    @Test func beyondTheLimitDoesNothing() {
        var record = ringing(plan(maxSnoozes: 1))
        _ = rules().snooze(&record, ring: .main)
        let before = record

        #expect(rules().snooze(&record, ring: .followUp).isEmpty)
        #expect(record == before)
    }

    @Test func isNotPossibleDuringAChallenge() {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)

        #expect(rules().snooze(&record, ring: .followUp).isEmpty)
        #expect(record.phase == .challenge)
    }

    @Test func theCountStartsOverTheNextMorning() {
        var record = ringing(plan(repeats: [1, 2, 3], maxSnoozes: 1))
        _ = rules().snooze(&record, ring: .main)
        let nextDay = rules(sevenAM + 86_400)

        #expect(nextDay.snooze(&record, ring: .main).followUp != nil)
        #expect(record.snoozesUsed == 1)
    }

    @Test func repeatedSnoozesLeaveOnlyOneAlarmPending() {
        var record = ringing(plan())
        _ = rules().snooze(&record, ring: .main)
        let first = record.followUp!
        let effects = rules(sevenAM + 86_400).snooze(&record, ring: .main)

        #expect(effects.contains(.cancel(first.id)))
    }
}

@Suite struct DuringTheChallenge {
    private func started(_ plan: AlarmPlan = plan(challenge: true)) -> AlarmRecord {
        var record = ringing(plan)
        _ = rules().stop(&record, ring: .main)
        return record
    }

    @Test func progressPushesTheReRingBack() {
        var record = started()
        let old = record.followUp!
        let effects = rules(sevenAM + 30).extendChallenge(&record)

        #expect(effects.first == .scheduleFollowUp(record.followUp!, record.plan, .startChallenge, record.plan.steadySound))
        #expect(effects.contains(.cancel(old.id)))
        #expect(record.followUp?.at == sevenAM + 90)
    }

    @Test func leavingTheAppBringsTheAlarmBackQuickly() {
        var record = started()
        _ = rules(sevenAM + 5).leaveApp(&record)

        #expect(record.followUp?.at == sevenAM + 15)
    }

    @Test func leavingTheAppNeverDelaysTheAlarm() {
        var record = started()

        #expect(rules(sevenAM + 55).leaveApp(&record).isEmpty)
        #expect(record.followUp?.at == sevenAM + 60)
    }

    /// Locking the phone cuts the sound of an alarm that is ringing in the app,
    /// without stopping it.
    @Test func leavingTheAppWhileItRingsBringsTheAlarmBack() {
        var record = ringing(plan(repeats: [2, 3], challenge: true, fadeIn: 30))
        let effects = rules().leaveApp(&record, ringing: .main)

        #expect(effects.followUp?.at == sevenAM + 10)
        #expect(effects.sound?.fadeInSeconds == 0)
        #expect(effects.contains(.silence(record.mainID)))
        #expect(!effects.contains(.cancel(record.mainID)))
    }

    @Test func leavingTheAppWhileItRingsDoesNotUseUpASnooze() {
        var record = ringing(plan(maxSnoozes: 1))
        let effects = rules().leaveApp(&record, ringing: .main)

        #expect(effects.secondButton == .snooze)
        #expect(record.snoozesUsed == 0)
    }

    @Test func leavingTheAppDuringAReRingKeepsTheChallenge() {
        var record = started()
        let rung = record.followUp!
        let effects = rules(sevenAM + 65).leaveApp(&record, ringing: .followUp)

        #expect(record.phase == .challenge)
        #expect(record.followUp?.at == sevenAM + 75)
        #expect(effects.contains(.cancel(rung.id)))
    }

    @Test func leavingTheAppOtherwiseDoesNothing() {
        var record = ringing(plan())
        _ = rules().snooze(&record, ring: .main)

        #expect(rules().leaveApp(&record).isEmpty)
    }

    @Test func finishingCancelsTheReRing() {
        var record = started()
        let pending = record.followUp!
        let effects = rules().finishChallenge(&record, number: 0)

        #expect(effects.contains(.cancel(pending.id)))
        #expect(record.phase == .finished)
        #expect(record.followUp == nil)
    }

    @Test func finishingARepeatingAlarmKeepsTomorrow() {
        var record = started(plan(repeats: [2, 3], challenge: true))
        let effects = rules().finishChallenge(&record, number: 0)

        #expect(record.phase == .idle)
        #expect(!effects.contains(.cancel(record.mainID)))
    }
}

@Suite struct SeveralChallenges {
    private func started(_ count: Int = 3, repeats: [Int] = []) -> AlarmRecord {
        var plan = plan(repeats: repeats, challenge: true)
        plan.challengeCount = count
        var record = ringing(plan)
        _ = rules().stop(&record, ring: .main)
        return record
    }

    @Test func finishingOneStartsTheNextWithTheFullTime() {
        var record = started()
        let old = record.followUp!
        let effects = rules(sevenAM + 30).finishChallenge(&record, number: 0)

        #expect(record.phase == .challenge)
        #expect(record.challengesDone == 1)
        #expect(record.followUp?.at == sevenAM + 90)
        #expect(effects.contains(.cancel(old.id)))
        #expect(!effects.contains(.silence(record.mainID)))
    }

    @Test func onlyTheLastOneEndsTheAlarm() {
        var record = started()
        _ = rules().finishChallenge(&record, number: 0)
        _ = rules().finishChallenge(&record, number: 1)
        #expect(record.phase == .challenge)

        _ = rules().finishChallenge(&record, number: 2)
        #expect(record.phase == .finished)
        #expect(record.followUp == nil)
    }

    /// Tapping twice on the last answer must not skip the next challenge.
    @Test func finishingTheSameOneTwiceCountsOnce() {
        var record = started()
        _ = rules().finishChallenge(&record, number: 0)
        let before = record

        #expect(rules().finishChallenge(&record, number: 0).isEmpty)
        #expect(record == before)
    }

    @Test func finishedOnesStayFinishedWhenTheAlarmRingsAgain() {
        var record = started()
        _ = rules().finishChallenge(&record, number: 0)
        _ = rules(sevenAM + 5).leaveApp(&record)
        _ = rules(sevenAM + 20).stop(&record, ring: .followUp)

        #expect(record.phase == .challenge)
        #expect(record.challengesDone == 1)
    }

    @Test func theNextMorningStartsWithTheFirst() {
        var record = started(2, repeats: [2, 3])
        _ = rules().finishChallenge(&record, number: 0)
        _ = rules().finishChallenge(&record, number: 1)
        #expect(record.challengesDone == 0)

        // Also when yesterday's was never finished
        record = started(2, repeats: [2, 3])
        _ = rules().finishChallenge(&record, number: 0)
        _ = rules(sevenAM + 86_400).stop(&record, ring: .main)
        #expect(record.challengesDone == 0)
    }

    @Test func nothingCanBeFinishedBeforeStop() {
        var record = ringing(plan(challenge: true))
        #expect(rules().finishChallenge(&record, number: 0).isEmpty)
        #expect(record.phase == .idle)
    }
}

@Suite struct OpeningTheApp {
    private func sync(
        _ plans: [AlarmPlan], _ records: [AlarmRecord], live: Set<UUID>, ringing: Set<UUID> = [],
        at now: Date = sevenAM - 3600
    ) -> AlarmRules.SyncResult {
        rules(now).sync(plans: plans, records: records, live: live, ringing: ringing)
    }

    @Test func changesNothingWhenEverythingMatches() {
        let record = ringing(plan(repeats: [1, 2]))
        let result = sync([record.plan], [record], live: [record.mainID, record.backup!.id])

        #expect(result.effects.isEmpty)
        #expect(result.records == [record])
    }

    @Test func leavesARingingAlarmAlone() {
        let record = ringing(plan())
        let result = sync(
            [record.plan], [record], live: [record.mainID], ringing: [record.mainID], at: sevenAM + 30)

        #expect(result.effects.isEmpty)
    }

    @Test func leavesAChallengeAlone() {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        let result = sync([record.plan], [record], live: [record.followUp!.id, record.backup!.id], at: sevenAM + 20)

        #expect(result.effects.isEmpty)
        #expect(result.records == [record])
        #expect(result.finished.isEmpty)
    }

    @Test func restoresALostChallengeReRing() {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        let result = sync([record.plan], [record], live: [], at: sevenAM + 600)

        #expect(result.effects.followUp?.at == sevenAM + 660)
        #expect(result.records.first?.phase == .challenge)
    }

    @Test func givesUpOnAChallengeAbandonedForHours() {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        let result = sync([record.plan], [record], live: [], at: sevenAM + 5 * 3600)

        #expect(result.effects == [.cancel(record.followUp!.id), .cancel(record.backup!.id)])
        #expect(result.finished == ["a"])
    }

    @Test func setsAnAlarmThatIsMissing() {
        let record = ringing(plan(repeats: [1, 2]))
        let result = sync([record.plan], [record], live: [])

        #expect(result.effects.contains { if case .scheduleMain = $0 { true } else { false } })
    }

    @Test func setsANewAlarm() {
        let result = sync([plan()], [], live: [])

        #expect(result.records.count == 1)
        #expect(result.effects == [
            .scheduleMain(result.records[0].mainID, plan(), .snooze, plan().firstSound),
            .scheduleBackup(result.records[0].backup!, plan(), .snooze),
        ])
    }

    @Test func updatesAChangedAlarm() {
        let record = ringing(plan(repeats: [1, 2]))
        let result = sync([plan(repeats: [1, 2], hour: 8)], [record], live: [record.mainID])

        #expect(result.records.first?.plan.hour == 8)
        #expect(result.effects.suffix(2) == [.cancel(record.mainID), .cancel(record.backup!.id)])
    }

    @Test func removesADeletedAlarm() {
        let record = ringing(plan())
        let result = sync([], [record], live: [record.mainID])

        #expect(result.records.isEmpty)
        #expect(result.effects == [.cancel(record.mainID), .cancel(record.backup!.id)])
    }

    @Test func removesStrayAlarmsUnlessTheyAreRinging() {
        let stray = UUID(), loud = UUID()
        let result = sync([], [], live: [stray, loud], ringing: [loud])

        #expect(result.effects == [.cancel(stray)])
    }

    /// iOS removes a one-time alarm as soon as Stop is pressed, and the app may
    /// sync before the Stop action runs. It must not throw the alarm away.
    @Test func waitsForAStopThatHasNotArrivedYet() {
        let record = ringing(plan(challenge: true))
        let result = sync([record.plan], [record], live: [], at: sevenAM + 5)

        #expect(result.records == [record])
        #expect(result.effects.isEmpty)
        #expect(result.finished.isEmpty)
    }

    @Test func reportsAOneTimeAlarmAsFinishedInsteadOfSettingItAgain() {
        var record = ringing(plan())
        _ = rules().stop(&record, ring: .main)
        let result = sync([record.plan], [record], live: [], at: sevenAM + 60)

        #expect(result.finished == ["a"])
        #expect(result.effects.isEmpty)
    }

    @Test func treatsAnUnansweredOneTimeAlarmAsFinished() {
        let record = ringing(plan())
        let result = sync([record.plan], [record], live: [], at: sevenAM + 3600)

        #expect(result.finished == ["a"])
        #expect(result.effects == [.cancel(record.backup!.id)])
    }

    @Test func treatsAnUnansweredSnoozeAsFinished() {
        var record = ringing(plan(repeats: [1, 2]))
        _ = rules().snooze(&record, ring: .main)
        let result = sync([record.plan], [record], live: [record.mainID], at: sevenAM + 7200)

        #expect(result.records.first?.phase == .idle)
        #expect(result.finished.isEmpty)
    }
}

@Suite struct Setting {
    @Test func aSecondTimeStartsFresh() {
        var record = ringing(plan())
        _ = rules().stop(&record, ring: .main)
        let again = rules(sevenAM + 60).set(record.plan, replacing: record)

        #expect(again.record.phase == .idle)
        #expect(again.record.mainDue == sevenAM + 86_400)
    }

    @Test func replacesTheOldAlarmOnlyAfterTheNewOneExists() {
        let old = ringing(plan())
        let result = rules().set(plan(hour: 9), replacing: old)

        #expect(result.effects == [
            .scheduleMain(result.record.mainID, result.record.plan, .snooze, result.record.plan.firstSound),
            .scheduleBackup(result.record.backup!, result.record.plan, .snooze),
            .cancel(old.mainID), .cancel(old.backup!.id),
        ])
        #expect(result.record.mainID != old.mainID)
    }

    @Test func findsTheNextMatchingDay() {
        // From Tuesday 07:00, the next Monday or Wednesday 07:00 is tomorrow
        #expect(rules().set(plan(repeats: [1, 3]), replacing: nil).record.mainDue == sevenAM + 86_400)
    }

    @Test func survivesBeingSavedAndLoaded() throws {
        var record = ringing(plan(challenge: true))
        _ = rules().stop(&record, ring: .main)
        let loaded = try JSONDecoder().decode(AlarmRecord.self, from: JSONEncoder().encode(record))

        #expect(loaded == record)
    }

    /// If this fails, an app update forgets every alarm that is set.
    @Test func loadsAlarmsSavedByOlderVersions() throws {
        let saved = """
            {"plan":{"id":"a","label":"Work","hour":7,"minute":0,"repeatDays":[1],"sound":"bell.wav",
             "snoozeMinutes":5,"maxSnoozes":3,"hasChallenge":true,"volume":60,"fadeInSeconds":0,
             "soundInChallenge":true,"wakeCheckMinutes":5},
             "mainID":"E621E1F8-C36C-495A-93FC-0C247A3E6E5F","mainDue":0,"phase":"challenge","snoozesUsed":2,
             "followUp":{"id":"E621E1F8-C36C-495A-93FC-0C247A3E6E50","at":60}}
            """
        let record = try JSONDecoder().decode(AlarmRecord.self, from: Data(saved.utf8))

        #expect(record.plan.challengeCount == 1)
        #expect(record.challengesDone == 0)
        #expect(record.phase == .challenge)
        #expect(record.snoozesUsed == 2)
        #expect(record.followUp != nil)
    }
}
