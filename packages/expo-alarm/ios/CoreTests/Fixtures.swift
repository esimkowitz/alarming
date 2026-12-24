import Foundation

@testable import ExpoAlarmCore

/// Tuesday 22 December 2026, 07:00 UTC
let sevenAM = Date(timeIntervalSince1970: 1_797_922_800)

func rules(_ now: Date = sevenAM) -> AlarmRules {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return AlarmRules(now: now, calendar: calendar)
}

/// An alarm that was set the evening before.
func made(_ plan: AlarmPlan) -> AlarmRecord {
    rules(sevenAM - 36_000).set(plan, replacing: nil).record
}
