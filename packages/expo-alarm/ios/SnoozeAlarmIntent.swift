import AppIntents
import AlarmKit

/**
 * App Intent for the Snooze button on the AlarmKit Lock Screen UI.
 *
 * Uses LiveActivityIntent for AlarmKit compatibility.
 * LiveActivityIntent ensures the intent runs in the main app process
 * (not an extension) so AlarmScheduler.shared is available.
 *
 * With openAppWhenRun = false, the app stays in background while snooze executes.
 */
@available(iOS 26.0, *)
public struct SnoozeAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Snooze Alarm"
    public static var description = IntentDescription("Snooze the alarm for a few more minutes")

    // We need openAppWhenRun = true for the intent to actually execute
    // With false, the intent doesn't get invoked (likely iOS 26 beta bug)
    // The app will briefly foreground but snooze will work
    public static var openAppWhenRun: Bool = true

    /// The alarm ID to snooze - stored as simple property, set at creation time
    public var alarmId: String

    public init() {
        self.alarmId = ""
    }

    public init(alarmId: String) {
        self.alarmId = alarmId
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        // Log to multiple places to debug if intent is being called
        NSLog("[SnoozeIntent] ========== PERFORM CALLED ==========")
        NSLog("[SnoozeIntent] alarmId: %@", alarmId)

        // Also write to UserDefaults as proof the intent ran
        UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "com.alarming.snoozeIntentLastRun")
        UserDefaults.standard.set(alarmId, forKey: "com.alarming.snoozeIntentLastAlarmId")

        guard !alarmId.isEmpty else {
            NSLog("[SnoozeIntent] No alarm ID provided")
            return .result()
        }

        // Snooze with defaults (10 min, max 3)
        do {
            NSLog("[SnoozeIntent] Calling AlarmScheduler.shared.snoozeAlarm...")
            try await AlarmScheduler.shared.snoozeAlarm(alarmId, durationMinutes: 10, maxSnoozes: 3)
            NSLog("[SnoozeIntent] Snooze successful")
        } catch {
            NSLog("[SnoozeIntent] Failed to snooze alarm: %@", String(describing: error))
        }

        return .result()
    }
}

/**
 * Helper to create a SnoozeAlarmIntent for use with AlarmKit scheduling.
 */
@available(iOS 26.0, *)
extension SnoozeAlarmIntent {
    /// Create an intent configured for a specific alarm
    public static func intent(for alarmId: String) -> SnoozeAlarmIntent {
        return SnoozeAlarmIntent(alarmId: alarmId)
    }
}
