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

/// What waits for the app, by alarm.
private func waiting(_ book: AlarmBook) -> [String: OutsideChange.Kind] { book.outbox.mapValues(\.kind) }

/// The app says that it has saved everything it was given.
private func revisions(_ book: AlarmBook) -> [String: Int] { book.outbox.mapValues(\.revision) }

@Suite struct TheBook {
    @Test func aSwitchFromOutsideIsKeptForTheApp() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)

        #expect(book.entries[0].isOn == false)
        #expect(waiting(book) == ["a": .switched])
    }

    @Test func aChangeTheAppHasNotSavedWinsOverItsOlderValue() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.replace(with: [entry(isOn: true), entry("b")])

        #expect(book.entries.map(\.isOn) == [false, true])
        #expect(waiting(book) == ["a": .switched])
    }

    /// Everything else about it is the app's.
    @Test func aSwitchChangesNothingButTheSwitch() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        var later = entry()
        later.plan.hour = 9
        book.replace(with: [later])

        #expect(book["a"]?.plan.hour == 9)
        #expect(book["a"]?.isOn == false)
    }

    @Test func savingInTheAppWinsOverAnEarlierSwitch() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.save(entry(isOn: true))

        #expect(book.entries.map(\.isOn) == [true])
        #expect(book.outbox.isEmpty)
    }

    @Test func aChangeGoesOnceTheAppHasSavedIt() {
        var book = AlarmBook(entries: [entry(), entry("b")])
        book.switchFromOutside("a", on: false)
        book.switchFromOutside("b", on: false)
        let read = revisions(book)
        book.switchFromOutside("b", on: true)
        book.outsideSaved(read)

        #expect(waiting(book) == ["b": .switched])
    }

    /// The app is still saving the first switch when it saves the alarm itself, and it is switched again.
    @Test func aLateConfirmationNeverCoversANewerChange() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        let read = revisions(book)
        book.save(entry())
        book.switchFromOutside("a", on: false)
        book.outsideSaved(read)

        #expect(waiting(book) == ["a": .switched])
    }

    @Test func aDeletedAlarmLeavesNothingBehind() {
        var book = AlarmBook(entries: [entry()])
        book.switchFromOutside("a", on: false)
        book.delete("a")

        #expect(book.entries.isEmpty)
        #expect(book.outbox.isEmpty)
    }

    @Test func anAlarmItDoesNotKnowCannotBeSwitched() {
        var book = AlarmBook(entries: [])
        book.switchFromOutside("gone", on: true)
        #expect(book.outbox.isEmpty)
    }

    @Test func theOldestChangeComesFirst() {
        var book = AlarmBook(entries: [entry("b"), entry("a")])
        book.create(entry("c"))
        book.switchFromOutside("a", on: false)
        book.deleteFromOutside("b")

        #expect(book.waiting.map(\.id) == ["c", "a", "b"])
        #expect(book.waiting.map { $0.entry?.isOn } == [true, false, nil])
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

/// Siri and the switch in Control Center must never be a way out of a morning.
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
        #expect(waiting(book) == ["new": .created])
    }

    /// The app may have it as it was before Siri changed it again.
    @Test func isLikeAnyOtherOnceTheAppHasIt() {
        var book = book()
        var later = entry("new")
        later.plan.hour = 8
        book.edit(later)
        book.replace(with: [entry(), entry("new")])

        #expect(book.entries.map(\.plan.hour) == [7, 8])
        #expect(waiting(book) == ["new": .edited])
    }

    @Test func goesFromTheListOnceTheAppSaysItSavedIt() {
        var book = book()
        book.outsideSaved(revisions(book))

        #expect(book.outbox.isEmpty)
        #expect(book["new"] != nil)
    }

    @Test func savingOrDeletingInTheAppEndsTheWait() {
        var saved = book()
        saved.save(entry("new"))
        var deleted = book()
        deleted.delete("new")

        #expect(saved.outbox.isEmpty)
        #expect(deleted.outbox.isEmpty)
        #expect(deleted["new"] == nil)
    }

    @Test func canBeSwitchedOffBeforeTheAppHasIt() {
        var book = book()
        book.switchFromOutside("new", on: false)
        book.replace(with: [entry()])

        #expect(book["new"]?.isOn == false)
        #expect(waiting(book) == ["new": .created])
    }

    /// The app is saving it as it was when Siri changes it again.
    @Test func aChangeWhileTheAppSavesItIsNotLost() {
        var book = book()
        let read = revisions(book)
        var later = entry("new")
        later.plan.hour = 8
        book.edit(later)
        book.outsideSaved(read)

        #expect(waiting(book) == ["new": .created])
        #expect(book["new"]?.plan.hour == 8)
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

        #expect(waiting(book) == ["a": .switched])
    }

    /// What was made, changed or deleted before the app was updated still reaches it.
    @Test func whatWaitedInAnOlderVersionStillDoes() throws {
        let old = #"""
            {"entries":[],"changes":{"made":false,"switched":true,"edited":false},
             "created":["made"],"edited":{"edited":2},"deleted":["gone"]}
            """#
        let book = try JSONDecoder().decode(AlarmBook.self, from: Data(old.utf8))

        #expect(waiting(book) == ["made": .created, "switched": .switched, "edited": .edited, "gone": .deleted])
        #expect(Set(revisions(book).values).count == 4)
    }

    @Test func isReadBackAsItWasSaved() throws {
        var book = book()
        book.deleteFromOutside("a")

        #expect(try JSONDecoder().decode(AlarmBook.self, from: JSONEncoder().encode(book)) == book)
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
