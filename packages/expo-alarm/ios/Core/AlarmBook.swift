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
    /// Alarms made outside the app that its database does not have yet.
    var created: Set<String> = []
    /// Alarms changed outside the app that its database still has as they were. Each counts its changes,
    /// so that the app cannot confirm one it has not seen.
    var edited: [String: Int] = [:]
    /// Alarms deleted outside the app that its database still has.
    var deleted: Set<String> = []

    subscript(id: String) -> BookEntry? { entries.first { $0.plan.id == id } }

    /// The user saved or switched the alarm in the app.
    mutating func save(_ entry: BookEntry) {
        changes[entry.plan.id] = nil
        created.remove(entry.plan.id)
        edited[entry.plan.id] = nil
        deleted.remove(entry.plan.id)
        if let index = entries.firstIndex(where: { $0.plan.id == entry.plan.id }) {
            entries[index] = entry
        } else {
            entries.append(entry)
        }
    }

    mutating func delete(_ id: String) {
        entries.removeAll { $0.plan.id == id }
        changes[id] = nil
        created.remove(id)
        edited[id] = nil
    }

    /// Everything the app has.
    mutating func replace(with saved: [BookEntry]) {
        let ids = Set(saved.map(\.plan.id))
        created.subtract(ids)
        deleted.formIntersection(ids)
        edited = edited.filter { ids.contains($0.key) }
        let waiting = entries.filter { created.contains($0.plan.id) }
        entries = saved.filter { !deleted.contains($0.plan.id) }.map { entry in
            var entry = edited[entry.plan.id] == nil ? entry : self[entry.plan.id] ?? entry
            entry.isOn = changes[entry.plan.id] ?? entry.isOn
            return entry
        }
        entries += waiting
        changes = changes.filter { self[$0.key] != nil }
    }

    /// The user made an alarm without opening the app.
    mutating func create(_ entry: BookEntry) {
        save(entry)
        created.insert(entry.plan.id)
    }

    /// The app has these in its database now.
    mutating func createdSaved(_ ids: [String]) {
        created.subtract(ids)
    }

    /// The user changed an alarm without opening the app.
    mutating func edit(_ entry: BookEntry) {
        let id = entry.plan.id
        guard let index = entries.firstIndex(where: { $0.plan.id == id }) else { return }
        entries[index] = entry
        changes[id] = nil
        if !created.contains(id) { edited[id, default: 0] += 1 }
    }

    /// The user deleted an alarm without opening the app.
    mutating func deleteFromOutside(_ id: String) {
        delete(id)
        deleted.insert(id)
    }

    /// The app has these edits in its database now.
    mutating func editsSaved(_ done: [String: Int]) {
        edited = edited.filter { done[$0.key] != $0.value }
    }

    /// The app has deleted these from its database.
    mutating func deletionsSaved(_ ids: [String]) {
        deleted.subtract(ids)
    }

    /// One-time alarms that are done. The app switches off those it has, but not one it would then
    /// save from here as still on.
    mutating func finished(_ ids: [String]) {
        for index in entries.indices {
            let id = entries[index].plan.id
            if ids.contains(id), created.contains(id) || edited[id] != nil { entries[index].isOn = false }
        }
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

extension AlarmBook {
    /// Reads a book saved by an older version, which lacks the newer fields.
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        self.init(
            entries: try values.decode([BookEntry].self, forKey: .entries),
            changes: try values.decode([String: Bool].self, forKey: .changes),
            created: try values.decodeIfPresent(Set<String>.self, forKey: .created) ?? [],
            edited: try values.decodeIfPresent([String: Int].self, forKey: .edited) ?? [:],
            deleted: try values.decodeIfPresent(Set<String>.self, forKey: .deleted) ?? [])
    }
}
