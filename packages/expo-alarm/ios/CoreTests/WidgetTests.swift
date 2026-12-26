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

    @Test func aOneTimeAlarmThatIsDoneHasNone() {
        var record = made(plan())
        _ = rules().stop(&record, ring: .main)
        #expect(next(3, of: record, at: sevenAM + 10).isEmpty)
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
