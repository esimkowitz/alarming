import Foundation
import Testing

@testable import ExpoAlarmCore

private func plan(challenges: Int = 0, snoozes: Int = 3, check: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: [1], sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: snoozes, challengeCount: challenges, wakeCheckMinutes: check)
}

private func entry(_ id: String = "a", hour: Int = 7, isOn: Bool = true) -> BookEntry {
    var plan = plan()
    plan.id = id
    plan.hour = hour
    return BookEntry(plan: plan, title: "Work", isOn: isOn)
}

/// Siri's snooze and dismiss press the alarm's own buttons, and no more than they can.
@Suite struct AnsweringWithSiri {
    @Test func aRingingAlarmCanBeSnoozedAndDismissed() {
        #expect(rules().snoozeRefusal(made(plan()), ringing: .main) == nil)
        #expect(rules().dismissRefusal(made(plan()), ringing: true) == nil)
    }

    @Test func aQuietAlarmCanNeitherBeSnoozedNorDismissed() {
        #expect(rules().snoozeRefusal(made(plan()), ringing: nil) == .notRinging)
        #expect(rules().dismissRefusal(made(plan()), ringing: false) == .notRinging)
    }

    @Test func thereIsNoSnoozeBeyondTheAlarmsOwn() {
        #expect(rules().snoozeRefusal(made(plan(snoozes: 0)), ringing: .main) == .cannotSnooze)
    }

    @Test func aSnoozedAlarmCanBeDismissed() {
        var record = made(plan())
        _ = rules().snooze(&record, ring: .main)
        #expect(rules().dismissRefusal(record, ringing: false) == nil)
    }

    /// Stopping again would give the challenge more time.
    @Test func aWaitingChallengeCannotBeDismissed() {
        var record = made(plan(challenges: 1))
        _ = rules().stop(&record, ring: .main)
        #expect(rules().dismissRefusal(record, ringing: false) == .notRinging)
    }
}

@Suite struct ChangingAnAlarmWithSiri {
    @Test func changesOnlyWhatWasSaid() {
        let changed = entry().changed(AlarmChange(hour: 8, minute: 30), snoozesIfAllowed: 3)

        #expect(changed.plan.hour == 8)
        #expect(changed.plan.minute == 30)
        #expect(changed.plan.repeatDays == [1])
        #expect(changed.plan.label == "Work")
        #expect(changed.isOn)
    }

    @Test func aNewNameIsAlsoWhatItIsCalled() {
        let changed = entry().changed(AlarmChange(name: " Gym "), snoozesIfAllowed: 3)

        #expect(changed.plan.label == "Gym")
        #expect(changed.title == "Gym")
    }

    @Test func snoozeCanBeTakenAwayAndGivenBack() {
        let without = entry().changed(AlarmChange(canSnooze: false), snoozesIfAllowed: 2)
        let again = without.changed(AlarmChange(canSnooze: true), snoozesIfAllowed: 2)

        #expect(without.plan.maxSnoozes == 0)
        #expect(again.plan.maxSnoozes == 2)
        // One that has snoozes keeps its number
        #expect(entry().changed(AlarmChange(canSnooze: true), snoozesIfAllowed: 9) == entry())
    }
}

/// What Siri changed while the app was closed, until the app has it in its database.
@Suite struct ChangesMadeOutsideTheApp {
    @Test func anEditWinsOverTheAppsOlderValue() {
        var book = AlarmBook(entries: [entry()])
        book.edit(entry(hour: 8))
        book.replace(with: [entry()])

        #expect(book["a"]?.plan.hour == 8)
        #expect(book.edited.keys.sorted() == ["a"])
    }

    @Test func anEditIsDoneOnceTheAppSavedThatOne() {
        var book = AlarmBook(entries: [entry()])
        book.edit(entry(hour: 8))
        let first = book.edited
        book.edit(entry(hour: 9))
        book.editsSaved(first)

        #expect(book.edited.keys.sorted() == ["a"])
        book.editsSaved(book.edited)
        #expect(book.edited.isEmpty)
    }

    @Test func aDeletedAlarmDoesNotComeBack() {
        var book = AlarmBook(entries: [entry(), entry("b")])
        book.deleteFromOutside("a")
        book.replace(with: [entry(), entry("b")])

        #expect(book.entries.map(\.plan.id) == ["b"])
        #expect(book.deleted == ["a"])
    }

    @Test func aDeletionIsDoneOnceTheAppNoLongerHasIt() {
        var book = AlarmBook(entries: [entry()])
        book.deleteFromOutside("a")
        book.replace(with: [])

        #expect(book.deleted.isEmpty)
    }

    @Test func savingInTheAppWinsOverEverythingEarlier() {
        var edited = AlarmBook(entries: [entry()])
        edited.edit(entry(hour: 8))
        edited.save(entry(hour: 6))
        var deleted = AlarmBook(entries: [entry()])
        deleted.deleteFromOutside("a")
        deleted.save(entry())

        #expect(edited.edited.isEmpty)
        #expect(deleted.deleted.isEmpty)
    }

    @Test func aOneTimeAlarmThatWasEditedAndHasRungIsOff() {
        var book = AlarmBook(entries: [entry()])
        book.edit(entry(hour: 8))
        book.finished(["a"])

        #expect(book["a"]?.isOn == false)
    }
}
