import Foundation

extension AlarmPlan {
    /// An alarm made with Siri or Shortcuts: this one, which has the app's settings for a new alarm,
    /// with what was said. It has no challenge.
    func newEntry(id: String, hour: Int, minute: Int, repeatDays: [Int], name: String?) -> BookEntry {
        var plan = self
        plan.id = id
        plan.hour = hour
        plan.minute = minute
        plan.repeatDays = Set(repeatDays).filter((0...6).contains).sorted()
        let name = name?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        plan.label = name.isEmpty ? Self.unnamed : name
        plan.challengeCount = 0
        return BookEntry(plan: plan, title: plan.label, isOn: true)
    }

    /// The label of an alarm nobody named.
    static let unnamed = "Alarm"
}
