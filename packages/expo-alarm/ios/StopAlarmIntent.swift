import AppIntents
import AlarmKit

/**
 * App Intent for the Stop button on the AlarmKit Lock Screen UI.
 *
 * When tapped, this intent:
 * 1. Opens the app to the challenge screen
 * 2. Stores challenge state for the countdown timer
 * 3. The challenge screen shows a 60s countdown before audio resumes
 *
 * Uses LiveActivityIntent which is required for AlarmKit intents.
 * Includes openAppWhenRun to bring app to foreground.
 */
@available(iOS 26.0, *)
public struct StopAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Stop Alarm"
    public static var description = IntentDescription("Stop the alarm and open the challenge screen")

    // Open the app when this intent runs
    public static var openAppWhenRun: Bool = true

    /// The alarm ID to stop (passed from AlarmKit metadata)
    @Parameter(title: "Alarm ID")
    public var alarmId: String?

    public init() {}

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        // Store the alarm ID for the challenge screen to pick up
        if let alarmId = alarmId {
            UserDefaults.standard.set(alarmId, forKey: "com.alarming.pendingChallengeAlarmId")
            UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "com.alarming.challengeStartTime")
        }

        // Open the app via deep link to the challenge screen
        // The app's URL handler will route to challenge/stop
        if let alarmId = alarmId,
           let url = URL(string: "alarming://challenge/stop?alarmId=\(alarmId)") {
            await UIApplication.shared.open(url)
        }

        return .result()
    }
}

/**
 * Helper to create a StopAlarmIntent for use with AlarmKit scheduling.
 */
@available(iOS 26.0, *)
extension StopAlarmIntent {
    /// Create an intent configured for a specific alarm
    public static func intent(for alarmId: String) -> StopAlarmIntent {
        return StopAlarmIntent(alarmId: alarmId)
    }
}
