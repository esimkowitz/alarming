import Foundation
import Testing

@testable import ExpoAlarmCore

private let day: TimeInterval = 86_400
private let everyDay = [0, 1, 2, 3, 4, 5, 6]

private func plan(_ id: String = "a", repeats: [Int] = [], check: Int = 0) -> AlarmPlan {
    AlarmPlan(
        id: id, label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: 0, wakeCheckMinutes: check)
}

@Suite struct ComingRings {
    private func next(_ count: Int, of record: AlarmRecord, at now: Date) -> [Date] {
        let rings = rules(now).widgetRings(record, title: "Work").map(\.at).filter { $0 > now }
        return Array(rings.sorted().prefix(count))
    }

    @Test func aOneTimeAlarmRingsOnce() {
        #expect(next(3, of: made(plan()), at: sevenAM - 3600) == [sevenAM])
    }

    @Test func aRepeatingAlarmHasTheNextDaysToo() {
        let rings = next(3, of: made(plan(repeats: everyDay)), at: sevenAM - 3600)
        #expect(rings == [sevenAM, sevenAM + day, sevenAM + 2 * day])
    }

    @Test func aSnoozedAlarmRingsAgainFirst() {
        var record = made(plan(repeats: everyDay))
        _ = rules().snooze(&record, ring: .main)

        #expect(next(2, of: record, at: sevenAM + 10) == [sevenAM + 300, sevenAM + day])
    }

    /// The engine does not write the widgets again after it.
    @Test(arguments: [[], everyDay]) func moreTimeInAChallengeChangesNothing(repeats: [Int]) {
        var plan = plan(repeats: repeats)
        plan.challengeCount = 1
        var record = made(plan)
        _ = rules().stop(&record, ring: .main)
        let now = rules(sevenAM + 30)
        let before = now.widgetRings(record, title: "Work")

        let effects = now.extendChallenge(&record)
        #expect(record.phase == .challenge)
        #expect(now.widgetRings(record, title: "Work") == before)
        #expect(!effects.contains { if case .log = $0 { true } else { false } })
    }

    @Test func aOneTimeAlarmThatIsDoneHasNone() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        #expect(next(3, of: record, at: sevenAM + 10).isEmpty)
    }
}

/// Midnight turns "Tomorrow" into "Today", and the name of a day into "Tomorrow".
@Suite struct WhenAWidgetIsDrawnAgain {
    private let midnight = sevenAM - 7 * 3600
    private var calendar: Calendar { rules().calendar }

    private func dates(from now: Date, _ rings: [Date]) -> [Date] {
        WidgetSnapshot(rings: rings.map { .init(title: "Work", at: $0) }).dates(from: now, in: calendar)
    }

    @Test func atMidnightBeforeADailyAlarm() {
        let evening = midnight - 3600
        #expect(
            dates(from: evening, [sevenAM, sevenAM + day])
                == [evening, midnight, sevenAM, midnight + day, sevenAM + day])
    }

    @Test func onTheDayBeforeARingLaterInTheWeek() {
        #expect(
            dates(from: sevenAM, [sevenAM + 3 * day])
                == [sevenAM, midnight + 2 * day, midnight + 3 * day, sevenAM + 3 * day])
    }

    @Test func notForWhatHasPassed() {
        #expect(dates(from: sevenAM, [sevenAM - 60, sevenAM]) == [sevenAM])
    }

    @Test func onceForTwoAlarmsOnOneDay() {
        let evening = midnight - 3600
        #expect(dates(from: evening, [sevenAM, sevenAM + 60]) == [evening, midnight, sevenAM, sevenAM + 60])
    }

    /// The day before begins 23 or 25 hours earlier when the clocks change.
    @Test func atTheRealMidnightWhenTheClocksChange() {
        var berlin = calendar
        berlin.timeZone = TimeZone(identifier: "Europe/Berlin")!
        func at(_ day: Int, _ hour: Int) -> Date {
            berlin.date(from: DateComponents(year: 2026, month: 3, day: day, hour: hour))!
        }
        // The clocks go forward on 29 March
        let snapshot = WidgetSnapshot(rings: [.init(title: "Work", at: at(30, 7))])
        #expect(snapshot.dates(from: at(28, 12), in: berlin) == [at(28, 12), at(29, 0), at(30, 0), at(30, 7)])
    }
}

/// 22 December 2026 is when `sevenAM` is.
@Suite struct TheStreakOnAWidget {
    private let counted = Streak(current: 4, longest: 4, day: "2026-12-21", dayUp: true)

    private func event(_ kind: WakeEvent.Kind, morning: UUID, at: Date = sevenAM) -> WakeEvent {
        WakeEvent(morning: morning, alarmId: "a", label: "Work", kind: kind, at: at, utcOffsetMinutes: 0)
    }

    private func morning(_ kinds: [WakeEvent.Kind], at: Date = sevenAM) -> [WakeEvent] {
        let id = UUID()
        return kinds.map { event($0, morning: id, at: at) }
    }

    @Test func staysWithoutNewMornings() {
        #expect(counted.adding([]) == counted)
    }

    @Test func growsWithAMorningTheAppHasNotSeen() {
        let streak = counted.adding(morning([.rang, .up]))
        #expect(streak == Streak(current: 5, longest: 5, day: "2026-12-22", dayUp: true))
    }

    @Test func endsWithAMissedMorning() {
        let streak = counted.adding(morning([.rang, .up, .missed]))
        #expect(streak == Streak(current: 0, longest: 4, day: "2026-12-22", dayUp: false))
    }

    @Test func ignoresAMorningThatIsNotOverYet() {
        #expect(counted.adding(morning([.rang, .snoozed])) == counted)
    }

    @Test func countsADayOnce() {
        let twice = morning([.rang, .up]) + morning([.rang, .up], at: sevenAM + 3600)
        #expect(counted.adding(twice).current == 5)
        #expect(counted.adding(twice).adding(morning([.rang, .up])).current == 5)
    }

    @Test func gettingUpLaterMakesUpForADayThatWasNot() {
        let missed = counted.adding(morning([.rang, .missed]))
        #expect(missed.adding(morning([.rang, .up])).current == 1)
    }

    @Test func startsFromNothing() {
        let streak = Streak().adding(morning([.rang, .up]))
        #expect(streak == Streak(current: 1, longest: 1, day: "2026-12-22", dayUp: true))
    }
}
