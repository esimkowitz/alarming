import Foundation

/// What Siri was asked to change about an alarm. Nil leaves it as it is.
struct AlarmChange: Sendable {
    var isOn: Bool?
    var hour: Int?
    var minute: Int?
    var repeatDays: [Int]?
    var name: String?
    var canSnooze: Bool?
}

extension BookEntry {
    /// - Parameter snoozesIfAllowed: How many an alarm gets that had none.
    func changed(_ change: AlarmChange, snoozesIfAllowed: Int) -> BookEntry {
        var entry = self
        entry.isOn = change.isOn ?? isOn
        entry.plan.hour = change.hour ?? plan.hour
        entry.plan.minute = change.minute ?? plan.minute
        if let days = change.repeatDays {
            entry.plan.repeatDays = Set(days).filter((0...6).contains).sorted()
        }
        if let name = change.name?.trimmingCharacters(in: .whitespacesAndNewlines), !name.isEmpty {
            entry.plan.label = name
            entry.title = name
        }
        if let canSnooze = change.canSnooze {
            if !canSnooze {
                entry.plan.maxSnoozes = 0
            } else if plan.maxSnoozes == 0 {
                entry.plan.maxSnoozes = snoozesIfAllowed
            }
        }
        return entry
    }
}
