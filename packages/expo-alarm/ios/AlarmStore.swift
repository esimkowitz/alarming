import Foundation

/// Saves every alarm's record, what widgets need to know, and what happened until the app has copied
/// it. Lives in the App Group so that the widget extension can read the snapshot.
struct AlarmStore {
    private static let key = "alarmRecords"
    private static let logKey = "wakeLog"
    private static let bookKey = "alarmBook"
    private static let streakKey = "streak"
    private static let templateKey = "newAlarmTemplate"
    private static let triesKey = "stuckActivityTries"
    private let defaults: UserDefaults

    init() {
        let group = Bundle.main.object(forInfoDictionaryKey: "ExpoAlarmAppGroup") as? String
        defaults = group.flatMap(UserDefaults.init(suiteName:)) ?? .standard
    }

    func load() -> [AlarmRecord] {
        guard let data = defaults.data(forKey: Self.key) else { return [] }
        return (try? JSONDecoder().decode([AlarmRecord].self, from: data)) ?? []
    }

    func save(_ records: [AlarmRecord]) {
        defaults.set(try? JSONEncoder().encode(records), forKey: Self.key)
    }

    var book: AlarmBook {
        get { value(Self.bookKey) ?? AlarmBook() }
        nonmutating set { set(newValue, Self.bookKey) }
    }

    /// An alarm with the app's settings for a new one, for Siri to make one while the app is closed.
    var template: AlarmPlan? {
        get { value(Self.templateKey) }
        nonmutating set { set(newValue, Self.templateKey) }
    }

    /// As the app last counted it.
    var streak: Streak {
        get { value(Self.streakKey) ?? Streak() }
        nonmutating set { set(newValue, Self.streakKey) }
    }

    /// How often the app may still try to clear what a swiped alarm left in the Dynamic Island.
    var stuckActivityTries: Int {
        get { defaults.integer(forKey: Self.triesKey) }
        nonmutating set { defaults.set(newValue, forKey: Self.triesKey) }
    }

    var snapshot: WidgetSnapshot {
        get { WidgetSnapshot.load(from: defaults) }
        nonmutating set { set(newValue, WidgetSnapshot.key) }
    }

    private func value<T: Decodable>(_ key: String) -> T? {
        defaults.data(forKey: key).flatMap { try? JSONDecoder().decode(T.self, from: $0) }
    }

    private func set(_ value: some Encodable, _ key: String) {
        defaults.set(try? JSONEncoder().encode(value), forKey: key)
    }

    var log: [WakeEvent] {
        get {
            defaults.data(forKey: Self.logKey).flatMap { try? JSONDecoder().decode([WakeEvent].self, from: $0) } ?? []
        }
        nonmutating set { defaults.set(try? JSONEncoder().encode(newValue), forKey: Self.logKey) }
    }
}
