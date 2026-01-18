import AppIntents
import AlarmKit

/**
 * App Intent for the Snooze button on the AlarmKit Lock Screen UI.
 *
 * When tapped, this intent:
 * 1. Increments the snooze count for this alarm
 * 2. Calls AlarmScheduler to snooze the alarm
 * 3. Returns nil to hide the button when max snoozes reached
 *
 * Uses LiveActivityIntent which is required for AlarmKit intents.
 * Snooze count is tracked in UserDefaults so it persists across app launches
 * and can be checked BEFORE JS loads (for button visibility).
 */
@available(iOS 26.0, *)
public struct SnoozeAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Snooze Alarm"
    public static var description = IntentDescription("Snooze the alarm for a few more minutes")

    /// The alarm ID to snooze (passed from AlarmKit metadata)
    @Parameter(title: "Alarm ID")
    public var alarmId: String?

    /// Snooze duration in minutes
    @Parameter(title: "Duration", default: 10)
    public var durationMinutes: Int

    /// Maximum number of snoozes allowed
    @Parameter(title: "Max Snoozes", default: 3)
    public var maxSnoozes: Int

    public init() {}

    public init(alarmId: String, durationMinutes: Int = 10, maxSnoozes: Int = 3) {
        self.alarmId = alarmId
        self.durationMinutes = durationMinutes
        self.maxSnoozes = maxSnoozes
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        guard let alarmId = alarmId else {
            return .result()
        }

        // Check current snooze count
        let snoozeKey = "com.alarming.snoozeCount.\(alarmId)"
        let currentCount = UserDefaults.standard.integer(forKey: snoozeKey)

        // Don't snooze if max reached
        if currentCount >= maxSnoozes {
            print("[SnoozeIntent] Max snoozes (\(maxSnoozes)) reached for alarm \(alarmId)")
            return .result()
        }

        // Increment snooze count
        UserDefaults.standard.set(currentCount + 1, forKey: snoozeKey)
        print("[SnoozeIntent] Snooze count for \(alarmId): \(currentCount + 1)/\(maxSnoozes)")

        // Call AlarmScheduler to handle the snooze
        do {
            try await AlarmScheduler.shared.snoozeAlarm(alarmId, durationMinutes: durationMinutes)
        } catch {
            print("[SnoozeIntent] Failed to snooze alarm: \(error)")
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
    public static func intent(for alarmId: String, durationMinutes: Int = 10, maxSnoozes: Int = 3) -> SnoozeAlarmIntent {
        return SnoozeAlarmIntent(
            alarmId: alarmId,
            durationMinutes: durationMinutes,
            maxSnoozes: maxSnoozes
        )
    }
}
