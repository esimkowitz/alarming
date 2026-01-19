import AppIntents
import AlarmKit

/**
 * App Intent for the Snooze button on the AlarmKit Lock Screen UI.
 *
 * This is the Widget Extension version - it defines the type for AlarmKit registration.
 * Uses App Group UserDefaults to track snooze count across app/widget.
 */
@available(iOS 26.0, *)
public struct SnoozeAlarmIntent: LiveActivityIntent {
    public static var title: LocalizedStringResource = "Snooze Alarm"
    public static var description = IntentDescription("Snooze the alarm for a few more minutes")

    public var alarmId: String
    public var durationMinutes: Int
    public var maxSnoozes: Int

    public init() {
        self.alarmId = ""
        self.durationMinutes = 10
        self.maxSnoozes = 3
    }

    public init(alarmId: String, durationMinutes: Int = 10, maxSnoozes: Int = 3) {
        self.alarmId = alarmId
        self.durationMinutes = durationMinutes
        self.maxSnoozes = maxSnoozes
    }

    @MainActor
    public func perform() async throws -> some IntentResult {
        guard !alarmId.isEmpty else {
            return .result()
        }

        // Use App Group UserDefaults for cross-process access
        let defaults = UserDefaults(suiteName: "group.app.alarming")
        let snoozeKey = "com.alarming.snoozeCount.\(alarmId)"
        let currentCount = defaults?.integer(forKey: snoozeKey) ?? 0

        if currentCount >= maxSnoozes {
            return .result()
        }

        // Increment snooze count
        defaults?.set(currentCount + 1, forKey: snoozeKey)

        // Signal main app to handle snooze via App Group
        defaults?.set(alarmId, forKey: "com.alarming.pendingSnoozeAlarmId")
        defaults?.set(durationMinutes, forKey: "com.alarming.pendingSnoozeDuration")

        return .result()
    }
}

@available(iOS 26.0, *)
extension SnoozeAlarmIntent {
    public static func intent(for alarmId: String, durationMinutes: Int = 10, maxSnoozes: Int = 3) -> SnoozeAlarmIntent {
        return SnoozeAlarmIntent(
            alarmId: alarmId,
            durationMinutes: durationMinutes,
            maxSnoozes: maxSnoozes
        )
    }
}
