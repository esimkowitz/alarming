import Foundation
import Testing

@testable import ExpoAlarmCore

private func entry(_ id: String, _ title: String, _ hour: Int, _ minute: Int = 0) -> BookEntry {
    BookEntry(
        plan: AlarmPlan(
            id: id, label: title, hour: hour, minute: minute, repeatDays: [], sound: "bell.wav",
            snoozeMinutes: 5, maxSnoozes: 3, challengeCount: 0),
        title: title, isOn: true)
}

private let book = [entry("work", "Work", 7), entry("gym", "Gym Café", 18, 30), entry("late", "Alarm", 0, 5)]

private func found(_ query: String) -> [String] {
    AlarmSearch.matching(query, in: book).map(\.plan.id)
}

/// What Siri or Shortcuts heard, matched against the alarms.
@Suite struct FindingAnAlarm {
    @Test func byItsName() {
        #expect(found("work") == ["work"])
        #expect(found("cafe") == ["gym"])
    }

    @Test(arguments: ["7", "7:00", "07:00", "7 am", "7:00 a.m."])
    func byItsTime(_ query: String) {
        #expect(found(query) == ["work"])
    }

    @Test(arguments: ["18:30", "6:30", "6:30 PM"])
    func byEitherClock(_ query: String) {
        #expect(found(query) == ["gym"])
    }

    @Test func justAfterMidnight() {
        #expect(found("12:05 am") == ["late"])
    }

    @Test func notTheWrongHalfOfTheDay() {
        #expect(found("7 pm").isEmpty)
    }

    @Test func nothingForNoWords() {
        #expect(found("  ").isEmpty)
    }
}

@Suite struct TheNextAlarm {
    private let snapshot = WidgetSnapshot(rings: [
        .init(title: "Past", at: sevenAM - 60), .init(title: "Work", at: sevenAM + 60),
        .init(title: "Gym", at: sevenAM + 120),
    ])

    @Test func isTheFirstRingStillToCome() {
        #expect(snapshot.nextRing(after: sevenAM)?.title == "Work")
    }

    @Test func isNothingWhenNoneIsSet() {
        #expect(WidgetSnapshot().nextRing(after: sevenAM) == nil)
    }
}

/// An alarm Siri makes: the app's settings for a new one, with what was said.
@Suite struct MakingAnAlarm {
    private let template = AlarmPlan(
        id: "template", label: "Alarm", hour: 7, minute: 0, repeatDays: [], sound: "bell.wav",
        snoozeMinutes: 9, maxSnoozes: 2, challengeCount: 0, volume: 60, wakeCheckMinutes: 5)

    private func made(days: [Int] = [], name: String? = nil) -> BookEntry {
        template.newEntry(id: "new", hour: 6, minute: 45, repeatDays: days, name: name)
    }

    @Test func keepsTheSettingsAndTakesTheTime() {
        var expected = template
        expected.id = "new"
        expected.hour = 6
        expected.minute = 45

        #expect(made().plan == expected)
        #expect(made().isOn)
    }

    @Test func isCalledAlarmWithoutAName() {
        #expect(made(name: "  ").plan.label == "Alarm")
        #expect(made(name: nil).title == "Alarm")
    }

    @Test func takesItsName() {
        #expect(made(name: " Work ").plan.label == "Work")
        #expect(made(name: "Work").title == "Work")
    }

    @Test func takesEachDayOnceInOrder() {
        #expect(made(days: [5, 1, 5, 9]).plan.repeatDays == [1, 5])
    }
}

/// Which days an alarm repeats on, from how Siri's clock schema says it (iOS 27).
@Suite struct ReadingARepeatRule {
    @Test func dailyIsEveryDay() {
        #expect(RepeatRule(every: .day, interval: 1, weekdays: []).days == [0, 1, 2, 3, 4, 5, 6])
    }

    @Test func weeklyIsItsDaysInOrder() {
        #expect(RepeatRule(every: .week, interval: 1, weekdays: [5, 1]).days == [1, 5])
    }

    /// An alarm cannot do these, and setting something else would wake someone on the wrong day.
    @Test func whatAnAlarmCannotDoIsRefused() {
        #expect(RepeatRule(every: .other, interval: 1, weekdays: []).days == nil)
        #expect(RepeatRule(every: .week, interval: 2, weekdays: [1]).days == nil)
        #expect(RepeatRule(every: .week, interval: 1, weekdays: []).days == nil)
    }
}

@Suite struct MakingAnAlarmWithoutSnooze {
    private let template = AlarmPlan(
        id: "template", label: "Alarm", hour: 7, minute: 0, repeatDays: [], sound: "bell.wav",
        snoozeMinutes: 9, maxSnoozes: 2, challengeCount: 0)

    @Test func hasNoSnoozes() {
        let entry = template.newEntry(id: "new", hour: 6, minute: 0, repeatDays: [], name: nil, canSnooze: false)

        #expect(entry.plan.maxSnoozes == 0)
    }
}
