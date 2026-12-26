import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(_ id: String = "a", repeats: [Int] = [], challenges: Int = 0, check: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: id, label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: challenges, wakeCheckMinutes: check)
}

private func entry(_ id: String = "a", isOn: Bool = true) -> BookEntry {
    BookEntry(plan: plan(id), title: "Work", isOn: isOn)
}

/// The switch in Control Center must never be a way out of a morning.
@Suite struct SwitchingOffFromOutside {
    @Test func isAllowedBetweenMornings() {
        #expect(rules().canSwitchOff(made(plan()), ringing: false))
    }

    @Test func isRefusedWhileRinging() {
        #expect(!rules().canSwitchOff(made(plan()), ringing: true))
    }

    @Test func isRefusedWhileSnoozed() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(!rules().canSwitchOff(record, ringing: false))
    }

    @Test func isRefusedDuringAChallenge() {
        var record = made(plan(challenges: 1))
        _ = rules().stop(&record, ring: .main)
        #expect(!rules().canSwitchOff(record, ringing: false))
    }

    @Test func isRefusedUntilTheWakeUpCheckIsAnswered() {
        var record = made(plan(check: 5))
        _ = rules().stop(&record, ring: .main)
        #expect(!rules().canSwitchOff(record, ringing: false))
    }
}

@Suite struct TheBook {
    @Test func aSwitchFromOutsideIsKeptForTheApp() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)

        #expect(book.entries[0].isOn == false)
        #expect(book.changes == ["a": false])
    }

    @Test func aChangeTheAppHasNotSavedWinsOverItsOlderValue() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.replace(with: [entry(isOn: true), entry("b")])

        #expect(book.entries.map(\.isOn) == [false, true])
        #expect(book.changes == ["a": false])
    }

    @Test func savingInTheAppWinsOverAnEarlierSwitch() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.save(entry(isOn: true))

        #expect(book.entries.map(\.isOn) == [true])
        #expect(book.changes.isEmpty)
    }

    @Test func aChangeGoesOnceTheAppHasSavedIt() {
        var book = AlarmBook(entries: [entry(), entry("b")])
        book.switchFromOutside("a", on: false)
        book.switchFromOutside("b", on: false)
        book.switchFromOutside("b", on: true)
        // The app saved what it read before "b" was switched back on
        book.saved(["a": false, "b": false])

        #expect(book.changes == ["b": true])
    }

    @Test func aDeletedAlarmLeavesNothingBehind() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.delete("a")

        #expect(book.entries.isEmpty)
        #expect(book.changes.isEmpty)
    }

    @Test func anAlarmItDoesNotKnowCannotBeSwitched() {
        var book = AlarmBook(entries: [])
        book.switchFromOutside("gone", on: true)
        #expect(book.changes.isEmpty)
    }
}

/// iOS counts an alarm as ringing until its card is closed, long after it went quiet.
@Suite struct SwitchingOnFromOutside {
    private let minute: TimeInterval = 60

    private func switchOn(_ record: AlarmRecord?, at now: Date, ringing: Bool) -> SwitchOn {
        rules(now).switchOn(record, ringing: ringing)
    }

    @Test func setsOneThatIsOff() {
        #expect(switchOn(nil, at: sevenAM, ringing: false) == .set)
    }

    /// Setting it again would forget a snooze or a challenge.
    @Test func leavesOneThatIsStillToComeOrJustRang() {
        #expect(switchOn(made(plan()), at: sevenAM - minute, ringing: false) == .isSet)
        #expect(switchOn(made(plan()), at: sevenAM + minute, ringing: true) == .isSet)
    }

    @Test(arguments: [false, true]) func setsOneThatNobodyAnswered(ringing: Bool) {
        #expect(switchOn(made(plan()), at: sevenAM + 21 * minute, ringing: ringing) == .set)
    }

    /// Or switching it on would be a way out of the challenge.
    @Test(arguments: [plan(challenges: 1), plan(check: 5)])
    func isRefusedWhileOneThatNeedsAnAnswerCountsAsRinging(plan: AlarmPlan) {
        #expect(switchOn(made(plan), at: sevenAM + 21 * minute, ringing: true) == .refused(.unanswered))
        #expect(switchOn(made(plan), at: sevenAM + 21 * minute, ringing: false) == .set)
    }

    /// With its snoozes used up, an alarm without a challenge asks for one.
    @Test func isRefusedOnceTheSnoozesAreUsedUp() {
        var record = made(plan())
        record.snoozesUsed = 3
        #expect(switchOn(record, at: sevenAM + 21 * minute, ringing: true) == .refused(.unanswered))
    }

    @Test func setsOneWhoseMorningIsOver() {
        var record = made(plan(challenges: 1))
        record.phase = .finished
        #expect(switchOn(record, at: sevenAM + minute, ringing: true) == .set)
    }
}

/// Why Siri says it cannot switch an alarm off.
@Suite struct WhySwitchingOffIsRefused {
    private func refusal(_ record: AlarmRecord, ringing: Bool = false) -> SwitchRefusal? {
        rules().switchOffRefusal(record, ringing: ringing)
    }

    @Test func nothingStandsInTheWayBetweenMornings() {
        #expect(refusal(made(plan())) == nil)
    }

    @Test func itIsRinging() {
        #expect(refusal(made(plan()), ringing: true) == .ringing)
    }

    @Test func itIsSnoozed() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(refusal(record) == .snoozed)
    }

    @Test func aChallengeIsWaiting() {
        var record = made(plan(challenges: 1))
        _ = rules().stop(&record, ring: .main)
        #expect(refusal(record) == .challenge)
    }

    @Test func theWakeUpCheckIsComing() {
        var record = made(plan(check: 5))
        _ = rules().stop(&record, ring: .main)
        #expect(refusal(record) == .wakeCheck)
    }
}

/// An alarm Siri made while the app was closed, until the app has it in its database.
@Suite struct AlarmsCreatedOutsideTheApp {
    private func book() -> AlarmBook {
        var book = AlarmBook(entries: [entry()])
        book.create(entry("new"))
        return book
    }

    @Test func isKeptWhenTheAppDoesNotHaveItYet() {
        var book = book()
        book.replace(with: [entry()])

        #expect(book.entries.map(\.plan.id) == ["a", "new"])
        #expect(book.created == ["new"])
    }

    @Test func isTheAppsOnceTheAppHasIt() {
        var book = book()
        book.replace(with: [entry(), entry("new")])

        #expect(book.entries.map(\.plan.id) == ["a", "new"])
        #expect(book.created.isEmpty)
    }

    @Test func goesFromTheListOnceTheAppSaysItSavedIt() {
        var book = book()
        book.createdSaved(["new"])

        #expect(book.created.isEmpty)
        #expect(book["new"] != nil)
    }

    @Test func savingOrDeletingInTheAppEndsTheWait() {
        var saved = book()
        saved.save(entry("new"))
        var deleted = book()
        deleted.delete("new")

        #expect(saved.created.isEmpty)
        #expect(deleted.created.isEmpty)
        #expect(deleted["new"] == nil)
    }

    @Test func canBeSwitchedOffBeforeTheAppHasIt() {
        var book = book()
        book.switchFromOutside("new", on: false)
        book.replace(with: [entry()])

        #expect(book["new"]?.isOn == false)
    }

    /// Or the app would save it as on, and set it again for the next day.
    @Test func isOffOnceItHasRungForTheOnlyTime() {
        var book = book()
        book.finished(["new", "a"])

        #expect(book["new"]?.isOn == false)
        // The app's own are for the app to switch off
        #expect(book["a"]?.isOn == true)
    }

    @Test func aBookSavedByAnOlderVersionIsStillRead() throws {
        let old = #"{"entries":[],"changes":{"a":true}}"#
        let book = try JSONDecoder().decode(AlarmBook.self, from: Data(old.utf8))

        #expect(book.changes == ["a": true])
        #expect(book.created.isEmpty)
    }
}

/// A one-time alarm that has rung is off, whatever the book still says.
@Suite struct OneTimeAlarmsThatAreDone {
    private let minute: TimeInterval = 60

    private func isDone(_ record: AlarmRecord, at now: Date) -> Bool { rules(now).isDone(record) }

    @Test func notBeforeItRings() {
        #expect(!isDone(made(plan()), at: sevenAM - minute))
    }

    @Test func onceItWasStopped() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        #expect(isDone(record, at: sevenAM + 1))
    }

    /// Its backup may still ring, so it must not be set for tomorrow yet.
    @Test func notJustAfterItsSoundWasCut() {
        #expect(!isDone(made(plan()), at: sevenAM + 2 * minute))
    }

    @Test func onceNobodyAnswered() {
        #expect(isDone(made(plan()), at: sevenAM + 21 * minute))
    }

    @Test func onceNobodyAnsweredItsSnooze() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(!isDone(record, at: sevenAM + 21 * minute))
        #expect(isDone(record, at: sevenAM + 26 * minute))
    }

    @Test func aWaitingChallengeHasTwoHours() {
        var record = made(plan(challenges: 1))
        _ = rules().stop(&record, ring: .main)
        #expect(!isDone(record, at: sevenAM + 60 * minute))
        #expect(isDone(record, at: sevenAM + 122 * minute))
    }

    @Test func neverIfItRepeats() {
        #expect(!isDone(made(plan(repeats: [2])), at: sevenAM + 21 * minute))
    }

    /// iOS rings it at the new clock's 7:00, which may be still to come.
    @Test func notKnownInAnotherTimeZone() {
        var record = made(plan())
        record.zone = "Asia/Tokyo"
        #expect(!isDone(record, at: sevenAM + 21 * minute))
    }

    @Test func isShownAsOff() {
        let later = rules(sevenAM + 21 * minute)
        #expect(!later.asItIs(entry(), record: made(plan())).isOn)
        #expect(rules(sevenAM - minute).asItIs(entry(), record: made(plan())).isOn)
        #expect(later.asItIs(entry(), record: nil).isOn)
    }

    /// Siri renamed it, which must not set it for the next day.
    @Test func staysOffWhenRenamed() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        let changed = rules(sevenAM + minute).asItIs(entry(), record: record)
            .changed(AlarmChange(name: "Gym"), snoozesIfAllowed: 3)

        #expect(changed.title == "Gym")
        #expect(!changed.isOn)
    }
}
