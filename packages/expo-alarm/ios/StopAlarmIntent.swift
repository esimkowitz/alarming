import AppIntents
import AlarmKit
import UIKit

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
 *
 * Note: The alarmId is passed as a String (not @Parameter) because AlarmKit
 * serializes the intent when scheduling. We store a copy per-alarm.
 */
@available(iOS 26.0, *)
public struct StopAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Stop Alarm"
    public static var description = IntentDescription("Stop the alarm and open the challenge screen")

    // Open the app when this intent runs
    public static var openAppWhenRun: Bool = true

    /// The alarm ID to stop - stored as a simple property, not @Parameter
    /// This is set at creation time and serialized with the intent
    public var alarmId: String

    public init() {
        self.alarmId = ""
    }

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        print("[StopAlarmIntent] Performing for alarm: \(alarmId)")

        // Store the alarm ID for the challenge screen to pick up
        // This is the fallback for cold start scenarios
        if !alarmId.isEmpty {
            UserDefaults.standard.set(alarmId, forKey: "com.alarming.pendingChallengeAlarmId")
            UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "com.alarming.challengeStartTime")

            // Emit JS event - this is the primary mechanism when app is running
            AlarmEventEmitter.emitStopPressed(alarmId: alarmId)

            // Open the app via deep link (brings app to foreground)
            // Note: openAppWhenRun should handle this, but explicit open ensures it works
            if let url = URL(string: "alarming://challenge/stop?alarmId=\(alarmId)") {
                await UIApplication.shared.open(url)
            }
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
