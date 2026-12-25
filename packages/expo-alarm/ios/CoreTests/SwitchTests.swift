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
