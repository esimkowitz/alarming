import Foundation

/**
 * Utility for managing snooze counts independent of App Intents.
 * This is available on all iOS versions and can be called from the Expo module.
 */
enum SnoozeCountManager {
    private static func snoozeKey(for alarmId: String) -> String {
        "com.alarming.snoozeCount.\(alarmId)"
    }

    /// Check if snooze is still available for an alarm
    static func canSnooze(alarmId: String, maxSnoozes: Int = 3) -> Bool {
        let currentCount = UserDefaults.standard.integer(forKey: snoozeKey(for: alarmId))
        return currentCount < maxSnoozes
    }

    /// Reset snooze count for an alarm (call when alarm is dismissed)
    static func resetSnoozeCount(for alarmId: String) {
        UserDefaults.standard.removeObject(forKey: snoozeKey(for: alarmId))
    }

    /// Get current snooze count for an alarm
    static func getSnoozeCount(for alarmId: String) -> Int {
        UserDefaults.standard.integer(forKey: snoozeKey(for: alarmId))
    }

    /// Increment snooze count for an alarm
    static func incrementSnoozeCount(for alarmId: String) {
        let currentCount = getSnoozeCount(for: alarmId)
        UserDefaults.standard.set(currentCount + 1, forKey: snoozeKey(for: alarmId))
    }
}
