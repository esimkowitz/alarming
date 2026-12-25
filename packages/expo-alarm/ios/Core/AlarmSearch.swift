import Foundation

/// Finds the alarms that someone means by what they said or typed, for Siri and Shortcuts.
enum AlarmSearch {
    static func matching(_ query: String, in entries: [BookEntry]) -> [BookEntry] {
        let words = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !words.isEmpty else { return [] }
        let time = words.lowercased().filter { !$0.isWhitespace && $0 != "." }
        return entries.filter {
            $0.title.range(of: words, options: [.caseInsensitive, .diacriticInsensitive]) != nil
                || times($0.plan).contains(time)
        }
    }

    /// The ways to write its time, on either clock.
    private static func times(_ plan: AlarmPlan) -> Set<String> {
        let half = (plan.hour + 11) % 12 + 1
        let minute = String(format: "%02d", plan.minute)
        let part = plan.hour < 12 ? "am" : "pm"
        var times: Set = [
            "\(plan.hour):\(minute)", String(format: "%02d:", plan.hour) + minute,
            "\(half):\(minute)", "\(half):\(minute)\(part)",
        ]
        if plan.minute == 0 { times.formUnion(["\(half)", "\(half)\(part)"]) }
        return times
    }
}
