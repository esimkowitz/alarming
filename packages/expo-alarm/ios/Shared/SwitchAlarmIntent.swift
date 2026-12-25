import AppIntents

/// The switch in Control Center. This file is also compiled into the widget extension, but the
/// system runs the intent in the app, because it is a `LiveActivityIntent`.
struct SwitchAlarmIntent: SetValueIntent, LiveActivityIntent {
    static let title: LocalizedStringResource = "Switch Alarm"
    static let isDiscoverable = false

    @Parameter(title: "Alarm") var alarmId: String
    @Parameter(title: "On") var value: Bool

    init() {}
    init(alarmId: String) {
        self.alarmId = alarmId
    }

    func perform() async throws -> some IntentResult {
        #if canImport(ExpoModulesCore)
        try await AlarmEngine.shared.switchAlarm(alarmId, on: value)
        #endif
        return .result()
    }
}
