import AppIntents
import AlarmKit

/**
 * App Intent for the Stop button on the AlarmKit Lock Screen UI.
 *
 * This is the Widget Extension version - it defines the type for AlarmKit registration.
 * The actual perform() runs in the main app context via openAppWhenRun.
 */
@available(iOS 26.0, *)
public struct StopAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Stop Alarm"
    public static var description = IntentDescription("Stop the alarm and open the challenge screen")

    public static var openAppWhenRun: Bool = true

    public var alarmId: String

    public init() {
        self.alarmId = ""
    }

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        // Widget extension: just store state for main app to handle
        // openAppWhenRun=true brings the app to foreground
        if !alarmId.isEmpty {
            let defaults = UserDefaults(suiteName: "group.app.alarming")
            defaults?.set(alarmId, forKey: "com.alarming.pendingChallengeAlarmId")
            defaults?.set(Date().timeIntervalSince1970, forKey: "com.alarming.challengeStartTime")
        }
        return .result()
    }
}

@available(iOS 26.0, *)
extension StopAlarmIntent {
    public static func intent(for alarmId: String) -> StopAlarmIntent {
        return StopAlarmIntent(alarmId: alarmId)
    }
}
