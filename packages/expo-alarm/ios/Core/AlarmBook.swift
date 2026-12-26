import Foundation

/// An alarm as widgets and Control Center know it.
struct BookEntry: Codable, Equatable, Sendable {
    var plan: AlarmPlan
    /// Its name, or what stops it if it has none.
    var title: String
    var isOn: Bool
}

/// What happened to an alarm outside the app that the app's database does not have yet.
struct OutsideChange: Codable, Equatable, Sendable {
    /// The database has a new one not at all, and still has a deleted one. A switch is all that is new
    /// about a switched one.
    enum Kind: String, Codable, Sendable { case created, edited, switched, deleted }

    var kind: Kind
    /// Higher for each later change in the book, so that the app cannot confirm one it has not seen.
    var revision: Int
}

/// Every alarm, switched off too, so that one can be switched on while the app is closed. The app's
/// database has the last word, except about what is in the outbox.
struct AlarmBook: Codable, Equatable, Sendable {
    var entries: [BookEntry] = []
    /// By alarm, until the app has it.
    private(set) var outbox: [String: OutsideChange] = [:]
    private var lastRevision = 0

    init(entries: [BookEntry] = []) { self.entries = entries }

    subscript(id: String) -> BookEntry? { entries.first { $0.plan.id == id } }

    // MARK: - In the app

    /// The user saved or switched the alarm.
    mutating func save(_ entry: BookEntry) {
        outbox[entry.plan.id] = nil
        put(entry)
    }

    mutating func delete(_ id: String) {
        entries.removeAll { $0.plan.id == id }
        outbox[id] = nil
    }

    /// Everything the app has.
    mutating func replace(with saved: [BookEntry]) {
        let ids = Set(saved.map(\.plan.id))
        for (id, change) in outbox {
            if ids.contains(id) {
                // The app has a new one now, but maybe not what changed about it since
                if change.kind == .created { outbox[id]?.kind = .edited }
            } else if change.kind != .created {
                outbox[id] = nil
            }
        }
        let new = entries.filter { outbox[$0.plan.id]?.kind == .created }
        entries =
            saved.compactMap { entry in
                let ours = self[entry.plan.id]
                switch outbox[entry.plan.id]?.kind {
                case .deleted: return nil
                case .created, .edited: return ours ?? entry
                case .switched: return BookEntry(plan: entry.plan, title: entry.title, isOn: ours?.isOn ?? entry.isOn)
                case nil: return entry
                }
            } + new
    }

    /// One-time alarms that are done. The app switches off those it has, but not one it would then
    /// save from here as still on.
    mutating func finished(_ ids: [String]) {
        for index in entries.indices {
            let id = entries[index].plan.id
            if ids.contains(id), outbox[id] != nil { entries[index].isOn = false }
        }
    }

    // MARK: - Outside the app

    mutating func create(_ entry: BookEntry) {
        put(entry)
        note(.created, entry.plan.id)
    }

    mutating func edit(_ entry: BookEntry) {
        guard self[entry.plan.id] != nil else { return }
        put(entry)
        note(.edited, entry.plan.id)
    }

    mutating func switchFromOutside(_ id: String, on: Bool) {
        guard var entry = self[id] else { return }
        entry.isOn = on
        put(entry)
        note(.switched, id)
    }

    mutating func deleteFromOutside(_ id: String) {
        delete(id)
        note(.deleted, id)
    }

    /// What the app has to save, oldest first. A deleted alarm has no entry.
    var waiting: [(id: String, change: OutsideChange, entry: BookEntry?)] {
        outbox.sorted { $0.value.revision < $1.value.revision }.map { ($0.key, $0.value, self[$0.key]) }
    }

    /// The app has these revisions in its database now. An alarm that changed again since stays.
    mutating func outsideSaved(_ revisions: [String: Int]) {
        outbox = outbox.filter { revisions[$0.key] != $0.value.revision }
    }

    private mutating func put(_ entry: BookEntry) {
        if let index = entries.firstIndex(where: { $0.plan.id == entry.plan.id }) {
            entries[index] = entry
        } else {
            entries.append(entry)
        }
    }

    private mutating func note(_ kind: OutsideChange.Kind, _ id: String) {
        lastRevision += 1
        // A new alarm stays new and an edit stays an edit, or the app would save too little of it
        var kind = kind
        if let earlier = outbox[id]?.kind, kind != .deleted, earlier == .created || earlier == .edited {
            kind = earlier
        }
        outbox[id] = OutsideChange(kind: kind, revision: lastRevision)
    }
}

extension AlarmBook {
    /// How versions before the outbox saved what the app did not have yet.
    private enum OldKeys: String, CodingKey { case changes, created, edited, deleted }

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        self.init(entries: try values.decode([BookEntry].self, forKey: .entries))
        if let outbox = try values.decodeIfPresent([String: OutsideChange].self, forKey: .outbox) {
            self.outbox = outbox
            lastRevision = try values.decode(Int.self, forKey: .lastRevision)
            return
        }

        let old = try decoder.container(keyedBy: OldKeys.self)
        for id in try old.decodeIfPresent(Set<String>.self, forKey: .created) ?? [] { note(.created, id) }
        for id in try old.decodeIfPresent([String: Int].self, forKey: .edited)?.keys.sorted() ?? [] {
            note(.edited, id)
        }
        for id in try old.decodeIfPresent([String: Bool].self, forKey: .changes)?.keys.sorted() ?? [] {
            note(.switched, id)
        }
        for id in try old.decodeIfPresent(Set<String>.self, forKey: .deleted) ?? [] { note(.deleted, id) }
    }
}
