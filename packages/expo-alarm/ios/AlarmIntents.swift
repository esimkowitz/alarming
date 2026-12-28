import AppIntents

// The buttons on a ringing alarm. iOS starts the app if needed and runs these in
// it, even after a force quit. Each only passes the press on to the engine.
//
// `ring` says which ring the button belongs to, because iOS has already removed
// a stopped alarm by the time these run.

/// Stop, for an alarm without a challenge. Does not open the app.
struct StopAlarmIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Stop Alarm"
    static let isDiscoverable = false
    static let supportedModes: IntentModes = .background

    @Parameter(title: "Alarm") var alarmId: String
    @Parameter(title: "Ring") var ring: String

    init() {}
    init(alarmId: String, ring: Ring) {
        self.alarmId = alarmId
        self.ring = ring.rawValue
    }

    func perform() async throws -> some IntentResult {
        try await AlarmEngine.shared.stop(alarmId, ring: Ring(rawValue: ring))
        return .result()
    }
}

/// Stop, for an alarm with a challenge and for the wake-up check. Sets the
/// re-ring, then opens the app.
///
/// It starts in the background: iOS runs nothing of an intent that opens the app
/// first until the phone is unlocked, so a Stop on a locked phone would set no
/// re-ring, and stopping its backup too would end the alarm.
struct StartChallengeIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Start Challenge"
    static let isDiscoverable = false
    static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]

    @Parameter(title: "Alarm") var alarmId: String
    @Parameter(title: "Ring") var ring: String

    init() {}
    init(alarmId: String, ring: Ring) {
        self.alarmId = alarmId
        self.ring = ring.rawValue
    }

    func perform() async throws -> some IntentResult {
        try await AlarmEngine.shared.stop(alarmId, ring: Ring(rawValue: ring))
        // The alarm is set to ring again, so not getting into the app is no way out. No
        // `canContinueInForeground` check, which might skip asking for an unlock.
        try? await continueInForeground(alwaysConfirm: false)
        return .result()
    }
}

struct SnoozeAlarmIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Snooze Alarm"
    static let isDiscoverable = false
    static let supportedModes: IntentModes = .background

    @Parameter(title: "Alarm") var alarmId: String
    @Parameter(title: "Ring") var ring: String

    init() {}
    init(alarmId: String, ring: Ring) {
        self.alarmId = alarmId
        self.ring = ring.rawValue
    }

    func perform() async throws -> some IntentResult {
        try await AlarmEngine.shared.snooze(alarmId, ring: Ring(rawValue: ring))
        return .result()
    }
}
