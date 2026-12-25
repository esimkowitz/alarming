import AppIntents

/// An alarm as Siri and Shortcuts know it. Read from the book, so alarms that are off are there too.
public struct AlarmEntity: AppEntity {
    public static let typeDisplayRepresentation: TypeDisplayRepresentation = "Alarm"
    public static let defaultQuery = AlarmQuery()

    public var id: String
    @Property(title: "Name") public var name: String
    var subtitle: String

    public var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)", subtitle: "\(subtitle)")
    }

    init(_ entry: BookEntry) {
        id = entry.plan.id
        subtitle = Self.describe(entry.plan)
        name = entry.title
    }

    /// Its time and days, such as "7:00 AM, Mon Tue".
    private static func describe(_ plan: AlarmPlan) -> String {
        let calendar = Calendar.current
        let at = calendar.date(from: DateComponents(hour: plan.hour, minute: plan.minute)) ?? .now
        let time = at.formatted(date: .omitted, time: .shortened)
        guard !plan.repeatDays.isEmpty else { return time }
        let names = calendar.shortWeekdaySymbols
        let days =
            plan.repeatDays.count == names.count
            ? String(localized: "Every day")
            : plan.repeatDays.filter(names.indices.contains).map { names[$0] }.joined(separator: " ")
        return "\(time), \(days)"
    }
}

public struct AlarmQuery: EntityStringQuery {
    public init() {}

    public func entities(for identifiers: [String]) async throws -> [AlarmEntity] {
        AlarmStore().book.entries.filter { identifiers.contains($0.plan.id) }.map(AlarmEntity.init)
    }

    public func suggestedEntities() async throws -> [AlarmEntity] {
        AlarmStore().book.entries.map(AlarmEntity.init)
    }

    public func entities(matching string: String) async throws -> [AlarmEntity] {
        AlarmSearch.matching(string, in: AlarmStore().book.entries).map(AlarmEntity.init)
    }
}
