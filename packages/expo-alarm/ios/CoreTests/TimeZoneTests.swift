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
        #expect(zone.upcomingRings(result.records[0], limit: 3) == [sevenAM - hour])
    }
}
