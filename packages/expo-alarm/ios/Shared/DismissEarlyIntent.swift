import AppIntents

/// The button on the countdown of a snooze or an unfinished challenge. It opens the app, which shows
/// the challenge. This file is also compiled into the widget extension, but the system runs the
/// intent in the app, because it is a `LiveActivityIntent`.
struct DismissEarlyIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Dismiss Early"
    static let isDiscoverable = false
    static let supportedModes: IntentModes = .foreground(.immediate)

    @Parameter(title: "Alarm") var alarmId: String

    init() {}
    init(alarmId: String) {
        self.alarmId = alarmId
    }

    func perform() async throws -> some IntentResult {
        #if canImport(ExpoModulesCore)
        try await AlarmEngine.shared.dismissEarly(alarmId)
        #endif
        return .result()
    }
}
