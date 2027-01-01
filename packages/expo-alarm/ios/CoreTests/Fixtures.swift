import Foundation

@testable import ExpoAlarmCore

/// Tuesday 22 December 2026, 07:00 UTC
let sevenAM = Date(timeIntervalSince1970: 1_797_922_800)

let day: TimeInterval = 86_400
let everyDay = [0, 1, 2, 3, 4, 5, 6]

func rules(_ now: Date = sevenAM) -> AlarmRules {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    return AlarmRules(now: now, calendar: calendar)
}

/// An alarm that was set the evening before.
func made(_ plan: AlarmPlan) -> AlarmRecord {
    rules(sevenAM - 36_000).set(plan, replacing: nil).record
}

/// Every alarm that iOS should have for it.
func live(_ record: AlarmRecord) -> Set<UUID> {
    Set([record.mainID, record.followUp?.id].compactMap(\.self) + record.backups.map(\.id))
}

/// Stop was pressed at seven.
func stoppedAtSeven(_ plan: AlarmPlan) -> AlarmRecord {
    var record = made(plan)
    _ = rules().stop(&record, ring: .main)
    return record
}

/// The app is opened, with one alarm on.
func sync(_ record: AlarmRecord, live: Set<UUID>, at now: Date) -> AlarmRules.SyncResult {
    rules(now).sync(plans: [record.plan], records: [record], live: live, ringing: [])
}

func cancelBackups(of record: AlarmRecord) -> [AlarmEffect] {
    record.backups.map { .cancel($0.id) }
}
