import Foundation

extension AlarmPlan {
    /// An alarm made with Siri or Shortcuts: this one, which has the app's settings for a new alarm,
    /// with what was said. It has no challenge.
    func newEntry(
        id: String, hour: Int, minute: Int, repeatDays: [Int], name: String?, canSnooze: Bool = true
    ) -> BookEntry {
        var plan = self
        plan.id = id
        plan.hour = hour
        plan.minute = minute
        plan.repeatDays = Set(repeatDays).filter((0...6).contains).sorted()
        let name = name?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        plan.label = name.isEmpty ? Self.unnamed : name
        plan.challengeCount = 0
        if !canSnooze { plan.maxSnoozes = 0 }
        return BookEntry(plan: plan, title: plan.label, isOn: true)
    }

    /// The label of an alarm nobody named. The app calls it that too (`nameOf`).
    static let unnamed = "Alarm"
    /// How often an alarm can be snoozed if nothing else says.
    static let usualSnoozes = 3
}

/// How often an alarm is asked to repeat, in plain values: Apple's own type for it is not there on
/// Linux, where CI runs the tests.
struct RepeatRule: Sendable {
    enum Unit: Sendable { case day, week, other }

    var every: Unit
    var interval: Int
    /// 0 = Sunday to 6 = Saturday.
    var weekdays: [Int]

    /// The days an alarm repeats on. Nil if an alarm cannot repeat like this.
    var days: [Int]? {
        guard interval == 1 else { return nil }
        switch every {
        case .day: return Array(0...6)
        case .week: return weekdays.isEmpty ? nil : weekdays.sorted()
        case .other: return nil
        }
    }
}
