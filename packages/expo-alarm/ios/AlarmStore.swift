import Foundation

/// Saves every alarm's record. Lives in the App Group so that a widget can read
/// it too.
struct AlarmStore {
    private static let key = "alarmRecords"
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
}
