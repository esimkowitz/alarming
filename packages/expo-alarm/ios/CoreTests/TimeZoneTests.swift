import Foundation
import Testing

@testable import ExpoAlarmCore

private let hour: TimeInterval = 3600

private func plan(repeats: [Int] = []) -> AlarmPlan {
    AlarmPlan(
        id: "a", label: "Work", hour: 7, minute: 0, repeatDays: repeats, sound: "bell.wav",
        snoozeMinutes: 5, maxSnoozes: 3, challengeCount: 1, volume: 60, fadeInSeconds: 0)
}

/// The same rules on a phone that is now in another time zone.
private func rules(_ now: Date, in zone: String) -> AlarmRules {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: zone)!
    return AlarmRules(now: now, calendar: calendar)
}

private func live(_ record: AlarmRecord) -> Set<UUID> {
    Set([record.mainID, record.backup?.id].compactMap(\.self))
}

@Suite struct TimeZoneTests {
    @Test func aOneTimeAlarmIsDueAtTheSameClockTime() {
        let record = made(plan())
        let zone = rules(sevenAM - 8 * hour, in: "Etc/GMT-1")  // UTC+1
        let result = zone.sync(plans: [record.plan], records: [record], live: live(record), ringing: [])
        #expect(zone.widgetRings(result.records[0], title: "Work").map(\.at) == [sevenAM - hour])
    }

    /// Set at 21:00 UTC. Lands at 02:00 UTC, where it is 10:00, so 07:00 went by without a ring.
    @Test(arguments: [[], [0, 1, 2, 3, 4, 5, 6]]) func flyingEastIsNotAMissedMorning(repeats: [Int]) {
        let record = made(plan(repeats: repeats))
        let zone = rules(sevenAM - 5 * hour, in: "Etc/GMT-8")  // UTC+8
        let first = zone.sync(plans: [record.plan], records: [record], live: live(record), ringing: [])
        let later = rules(sevenAM - 4 * hour, in: "Etc/GMT-8").sync(
            plans: [record.plan], records: first.records, live: live(record), ringing: [])
        let logged = (first.effects + later.effects).filter { if case .log = $0 { true } else { false } }
        #expect(logged.isEmpty)
    }

    /// Stopped on the Lock Screen, before the app was opened in the new zone.
    @Test func theFirstRingInANewZoneLogsOnlyItself() {
        var record = made(plan(repeats: [0, 1, 2, 3, 4, 5, 6]))
        // 07:00 at UTC+8, a day later. Yesterday's 07:00 there is one that may not have rung.
        let effects = rules(sevenAM + 16 * hour, in: "Etc/GMT-8").stop(&record, ring: .main)
        let kinds = effects.compactMap { effect -> WakeEvent.Kind? in
            if case .log(let event) = effect { event.kind } else { nil }
        }
        #expect(kinds.filter { $0 == .rang }.count == 1)
        #expect(!kinds.contains(.missed))
    }

    @Test func aSnapshotKeepsClockTimesAndLeavesTimersAlone() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Etc/GMT-1")!
        let snapshot = WidgetSnapshot(
            rings: [
                .init(title: "Snoozed", at: sevenAM - 2 * hour),
                .init(title: "Work", at: sevenAM, followsClock: true),
            ], zone: "GMT")
        #expect(
            snapshot.moved(to: calendar, now: sevenAM - 3 * hour).rings.map(\.at) == [
                sevenAM - 2 * hour, sevenAM - hour,
            ])
    }

    /// What the widgets get, written at home (UTC), and then read in another zone.
    private func nextRing(_ record: AlarmRecord, written: Date, readAt now: Date, in zone: String) -> Date? {
        let rings = rules(written, in: "GMT").widgetRings(record, title: "Work")
        let snapshot = WidgetSnapshot(rings: rings, zone: "GMT")
        return snapshot.moved(to: rules(now, in: zone).calendar, now: now).nextRing(after: now)?.at
    }

    /// 07:00 has passed at home, but not an hour to the west.
    @Test(arguments: [[], [0, 1, 2, 3, 4, 5, 6]]) func aTimeThatPassedAtHomeComesAgainInTheWest(repeats: [Int]) {
        let now = sevenAM + hour / 2
        let record = rules(now, in: "GMT").set(plan(repeats: repeats), replacing: nil).record

        #expect(nextRing(record, written: now, readAt: now, in: "GMT") == sevenAM + 24 * hour)
        #expect(nextRing(record, written: now, readAt: now, in: "Etc/GMT+1") == sevenAM + hour)
    }

    /// Set at 21:00 UTC. At 02:00 UTC it is 10:00 at UTC+8, so 07:00 comes the day after.
    @Test(arguments: [[], [0, 1, 2, 3, 4, 5, 6]]) func aTimeThatPassedInTheEastComesTheNextDay(repeats: [Int]) {
        let record = made(plan(repeats: repeats))
        let next = nextRing(record, written: sevenAM - 10 * hour, readAt: sevenAM - 5 * hour, in: "Etc/GMT-8")
        #expect(next == sevenAM + 16 * hour)
    }

    /// A one-time alarm that has rung does not come back in the west.
    @Test func aRingThatWasMissedAtHomeStaysInThePast() {
        let record = made(plan())
        #expect(nextRing(record, written: sevenAM - hour, readAt: sevenAM + hour / 2, in: "Etc/GMT+1") == nil)
    }

    /// Another alarm was stopped in the new zone, which writes them all, before the app was opened.
    @Test func aOneTimeAlarmMovesBeforeTheAppIsOpened() {
        let west = rules(sevenAM - 5 * hour, in: "Etc/GMT+1")
        #expect(west.widgetRings(made(plan()), title: "Work").map(\.at) == [sevenAM + hour])
    }
}
