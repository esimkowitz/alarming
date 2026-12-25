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
