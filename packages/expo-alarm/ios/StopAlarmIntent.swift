import AppIntents
import AlarmKit
import UIKit

// MARK: - StopAlarmWithChallengeIntent

/**
 * App Intent for the Stop button when the alarm HAS a challenge configured.
 *
 * When tapped, this intent:
 * 1. Opens the app to the challenge screen (openAppWhenRun = true)
 * 2. Stores challenge state for the countdown timer
 * 3. The challenge screen shows a 60s countdown before audio resumes
 *
 * Uses LiveActivityIntent which is required for AlarmKit intents.
 */
@available(iOS 26.0, *)
public struct StopAlarmWithChallengeIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Stop Alarm"
    public static var description = IntentDescription("Stop the alarm and open the challenge screen")

    // Open the app when this intent runs - required for challenge flow
    public static var openAppWhenRun: Bool = true

    /// The alarm ID to stop - must use @Parameter for serialization
    @Parameter(title: "Alarm ID")
    public var alarmId: String

    public init() {
        self.alarmId = ""
    }

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        print("[StopAlarmWithChallengeIntent] Performing for alarm: \(alarmId)")

        // Store the alarm ID for the challenge screen to pick up
        // Use App Group shared UserDefaults so the main app can read it
        if !alarmId.isEmpty {
            let sharedDefaults = UserDefaults(suiteName: "group.app.alarming")
            sharedDefaults?.set(alarmId, forKey: "com.alarming.pendingChallengeAlarmId")
            sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "com.alarming.challengeStartTime")
            sharedDefaults?.synchronize()
            print("[StopAlarmWithChallengeIntent] Stored pending challenge in App Group defaults")

            // The challenge snooze timer will be scheduled by JS when it enters challenge mode
            // JS has access to the alarm's soundId from the store

            // Open the app via deep link to the challenge screen
            if let url = URL(string: "alarming://challenge/stop?alarmId=\(alarmId)") {
                await UIApplication.shared.open(url)
            }
        }

        return .result()
    }
}

// MARK: - StopAlarmNoChallengeIntent

/**
 * App Intent for the Stop button when the alarm has NO challenge configured.
 *
 * When tapped, this intent dismisses the alarm directly without opening the app.
 * This provides a seamless experience - user taps Stop and the alarm silently dismisses.
 *
 * Uses LiveActivityIntent which is required for AlarmKit intents.
 */
@available(iOS 26.0, *)
public struct StopAlarmNoChallengeIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Dismiss Alarm"
    public static var description = IntentDescription("Dismiss the alarm without opening the app")

    // Do NOT open the app - just dismiss silently
    public static var openAppWhenRun: Bool = false

    /// The alarm ID to dismiss - must use @Parameter for serialization
    @Parameter(title: "Alarm ID")
    public var alarmId: String

    public init() {
        self.alarmId = ""
    }

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        print("[StopAlarmNoChallengeIntent] Dismissing alarm: \(alarmId)")

        if !alarmId.isEmpty {
            // Dismiss directly without opening the app
            try await AlarmScheduler.shared.dismissAlarm(alarmId)
        }

        return .result()
    }
}

// MARK: - Backward Compatibility

/// Type alias for backward compatibility - maps to the challenge version
@available(iOS 26.0, *)
public typealias StopAlarmIntent = StopAlarmWithChallengeIntent
