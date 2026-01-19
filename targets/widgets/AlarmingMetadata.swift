import Foundation
import AlarmKit

/**
 * Custom metadata stored with each AlarmKit alarm.
 * Conforms to AlarmKit's AlarmMetadata protocol for persistence.
 *
 * This data is persisted by AlarmKit alongside the alarm and survives
 * app restarts. It's retrieved when the alarm fires to emit the correct
 * event data to JavaScript.
 *
 * NOTE: This file is duplicated in the widget extension target.
 * The widget extension needs this type to display Live Activity UI.
 */
struct AlarmingMetadata: AlarmMetadata {
    /// Our app's alarm ID (matches the id from AlarmConfig)
    let alarmId: String

    /// Display label for the alarm
    let label: String?

    /// Sound identifier (maps to app's sound assets)
    let soundId: String?

    /// Whether snooze is enabled for this alarm
    let snoozeEnabled: Bool

    /// Snooze duration in minutes
    let snoozeDurationMinutes: Int

    /// Maximum number of snoozes allowed (default 3)
    let maxSnoozes: Int

    /// Custom data passed back when alarm fires (JSON encoded)
    let customDataJson: String?

    /// Whether this firing is a snooze occurrence
    var isSnooze: Bool

    /// Original schedule for rescheduling repeating alarms
    let hour: Int
    let minute: Int
    let repeatDays: [Int]

    init(
        alarmId: String,
        label: String? = nil,
        soundId: String? = nil,
        snoozeEnabled: Bool = true,
        snoozeDurationMinutes: Int = 10,
        maxSnoozes: Int = 3,
        customData: [String: Any]? = nil,
        isSnooze: Bool = false,
        hour: Int = 0,
        minute: Int = 0,
        repeatDays: [Int] = []
    ) {
        self.alarmId = alarmId
        self.label = label
        self.soundId = soundId
        self.snoozeEnabled = snoozeEnabled
        self.snoozeDurationMinutes = snoozeDurationMinutes
        self.maxSnoozes = maxSnoozes
        self.isSnooze = isSnooze
        self.hour = hour
        self.minute = minute
        self.repeatDays = repeatDays

        // Encode custom data as JSON string for Codable compliance
        if let data = customData {
            self.customDataJson = try? String(
                data: JSONSerialization.data(withJSONObject: data),
                encoding: .utf8
            )
        } else {
            self.customDataJson = nil
        }
    }

    /// Decode custom data back to dictionary
    func getCustomData() -> [String: Any]? {
        guard let json = customDataJson,
              let data = json.data(using: .utf8),
              let dict = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else {
            return nil
        }
        return dict
    }
}
