import Foundation

/// An alarm as widgets and Control Center know it.
struct BookEntry: Codable, Equatable, Sendable {
    var plan: AlarmPlan
    /// Its name, or what stops it if it has none.
    var title: String
    var isOn: Bool
}

/// Every alarm, switched off too, so that one can be switched on while the app is closed. The app's
/// database has the last word, except about a switch made outside the app that it has not saved yet.
struct AlarmBook: Codable, Equatable, Sendable {
    var entries: [BookEntry] = []
    /// Switches made outside the app, by alarm, until the app has them.
    var changes: [String: Bool] = [:]

    subscript(id: String) -> BookEntry? { entries.first { $0.plan.id == id } }

    /// The user saved or switched the alarm in the app.
    mutating func save(_ entry: BookEntry) {
        changes[entry.plan.id] = nil
        if let index = entries.firstIndex(where: { $0.plan.id == entry.plan.id }) {
            entries[index] = entry
        } else {
            entries.append(entry)
        }
    }

    mutating func delete(_ id: String) {
        entries.removeAll { $0.plan.id == id }
        changes[id] = nil
    }

    /// Everything the app has.
    mutating func replace(with saved: [BookEntry]) {
        entries = saved.map { entry in
            var entry = entry
            entry.isOn = changes[entry.plan.id] ?? entry.isOn
            return entry
        }
        changes = changes.filter { self[$0.key] != nil }
    }

    mutating func switchFromOutside(_ id: String, on: Bool) {
        guard let index = entries.firstIndex(where: { $0.plan.id == id }) else { return }
        entries[index].isOn = on
        changes[id] = on
    }

    /// The app has put these in its database. One switched again since stays.
    mutating func saved(_ done: [String: Bool]) {
        changes = changes.filter { done[$0.key] != $0.value }
    }
}
