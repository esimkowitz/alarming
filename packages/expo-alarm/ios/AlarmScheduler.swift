import Foundation
import AlarmKit

/**
 * Core business logic for AlarmKit integration.
 * Handles scheduling, cancellation, queries, and alarm state observation.
 *
 * AlarmKit requires @MainActor isolation for all interactions.
 */
@MainActor
final class AlarmScheduler {
    static let shared = AlarmScheduler()

    private let alarmManager = AlarmManager.shared

    /// Cache of scheduled alarms (UUID -> our alarm ID)
    private var alarmIdMap: [UUID: String] = [:]

    /// Track which alarms we've already emitted JS events for
    private var alertedAlarms: Set<UUID> = []

    /// Track alarms being canceled to avoid emitting events during cancellation
    private var cancelingAlarms: Set<String> = []

    /// Observation task for alarm updates
    private var observationTask: Task<Void, Never>?

    /// Callback for emitting events to JavaScript
    var onAlarmFired: (([String: Any]) -> Void)?

    private init() {}

    // MARK: - Authorization

    func getAuthorizationStatus() -> String {
        switch alarmManager.authorizationStatus {
        case .notDetermined:
            return "notDetermined"
        case .authorized:
            return "authorized"
        case .denied:
            return "denied"
        @unknown default:
            return "notDetermined"
        }
    }

    func requestAuthorization() async -> String {
        do {
            try await alarmManager.requestAuthorization()
            return getAuthorizationStatus()
        } catch {
            return "denied"
        }
    }

    // MARK: - Scheduling

    func scheduleAlarm(_ config: AlarmConfigRecord) async throws {
        let nextFireDate = calculateNextFireDate(
            hour: config.schedule.hour,
            minute: config.schedule.minute,
            repeatDays: config.schedule.repeatDays
        )

        let metadata = AlarmingMetadata(
            alarmId: config.id,
            label: config.label,
            soundId: config.soundId,
            snoozeEnabled: config.snoozeEnabled ?? true,
            snoozeDurationMinutes: config.snoozeDurationMinutes ?? 10,
            customData: config.data,
            isSnooze: false,
            hour: config.schedule.hour,
            minute: config.schedule.minute,
            repeatDays: config.schedule.repeatDays
        )

        // Create alarm attributes with our metadata
        let attributes = AlarmAttributes(metadata: metadata)

        // Resolve sound
        let sound = resolveSound(config.soundId)

        // Create the alarm configuration
        let alarmConfig = AlarmConfiguration(
            alarmDate: nextFireDate,
            attributes: attributes,
            sound: sound
        )

        // Schedule with AlarmKit
        let alarm = try await alarmManager.schedule(alarmConfig)

        // Track the mapping
        alarmIdMap[alarm.id] = config.id
    }

    private func calculateNextFireDate(hour: Int, minute: Int, repeatDays: [Int]) -> Date {
        let calendar = Calendar.current
        var components = DateComponents()
        components.hour = hour
        components.minute = minute
        components.second = 0

        // Find next occurrence of this time
        guard var date = calendar.nextDate(
            after: Date(),
            matching: components,
            matchingPolicy: .nextTime
        ) else {
            // Fallback: tomorrow at specified time
            return calendar.date(
                bySettingHour: hour,
                minute: minute,
                second: 0,
                of: Date().addingTimeInterval(86400)
            ) ?? Date().addingTimeInterval(60)
        }

        // If repeat days specified, find next matching day
        if !repeatDays.isEmpty {
            // Calendar.weekday: 1 = Sunday, 7 = Saturday
            // Our format: 0 = Sunday, 6 = Saturday
            var attempts = 0
            while attempts < 7 {
                let weekday = calendar.component(.weekday, from: date)
                let ourWeekday = weekday - 1 // Convert to 0-indexed
                if repeatDays.contains(ourWeekday) {
                    break
                }
                date = calendar.date(byAdding: .day, value: 1, to: date) ?? date
                attempts += 1
            }
        }

        return date
    }

    private func resolveSound(_ soundId: String?) -> AlertConfiguration.AlertSound {
        guard let soundId = soundId else {
            return .default
        }

        // Try to find the sound file in the bundle
        // Config plugin copies sounds to bundle as .wav files
        let name = soundId.replacingOccurrences(of: ".wav", with: "")
        if Bundle.main.url(forResource: name, withExtension: "wav") != nil {
            return .named(soundId)
        }

        return .default
    }

    // MARK: - Cancellation

    func cancelAlarm(_ id: String) async {
        cancelingAlarms.insert(id)
        defer { cancelingAlarms.remove(id) }

        // Find the AlarmKit alarm with this ID
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata,
                   metadata.alarmId == id {
                    try? await alarmManager.stop(alarm)
                    alarmIdMap.removeValue(forKey: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    return
                }
            }
            break // Only check once
        }
    }

    func cancelAllAlarms() async {
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata {
                    cancelingAlarms.insert(metadata.alarmId)
                    try? await alarmManager.stop(alarm)
                    alarmIdMap.removeValue(forKey: alarm.id)
                    alertedAlarms.remove(alarm.id)
                }
            }
            break
        }
        cancelingAlarms.removeAll()
    }

    // MARK: - Queries

    func getScheduledAlarms() async -> [[String: Any]] {
        var result: [[String: Any]] = []

        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata {
                    result.append(alarmToMap(alarm, metadata: metadata))
                }
            }
            break
        }

        return result
    }

    func getScheduledAlarm(_ id: String) async -> [String: Any]? {
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata,
                   metadata.alarmId == id {
                    return alarmToMap(alarm, metadata: metadata)
                }
            }
            break
        }
        return nil
    }

    private func alarmToMap(_ alarm: Alarm<AlarmingMetadata>, metadata: AlarmingMetadata) -> [String: Any] {
        return [
            "id": metadata.alarmId,
            "schedule": [
                "type": "relative",
                "hour": metadata.hour,
                "minute": metadata.minute,
                "repeatDays": metadata.repeatDays
            ],
            "label": metadata.label as Any,
            "soundId": metadata.soundId as Any,
            "nextFireDate": alarm.nextTriggerDate.map { Int64($0.timeIntervalSince1970 * 1000) } as Any
        ]
    }

    // MARK: - Snooze / Dismiss

    func snoozeAlarm(_ id: String, durationMinutes: Int) async throws {
        // Find the alarm
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata,
                   metadata.alarmId == id {
                    // Stop current alarm
                    try await alarmManager.stop(alarm)
                    alertedAlarms.remove(alarm.id)

                    // Schedule snooze alarm
                    let snoozeDate = Date().addingTimeInterval(Double(durationMinutes * 60))

                    var snoozeMetadata = metadata
                    snoozeMetadata.isSnooze = true

                    let attributes = AlarmAttributes(metadata: snoozeMetadata)
                    let sound = resolveSound(metadata.soundId)

                    let snoozeConfig = AlarmConfiguration(
                        alarmDate: snoozeDate,
                        attributes: attributes,
                        sound: sound
                    )

                    let newAlarm = try await alarmManager.schedule(snoozeConfig)
                    alarmIdMap[newAlarm.id] = id
                    return
                }
            }
            break
        }
    }

    func dismissAlarm(_ id: String) async throws {
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let metadata = alarm.attributes.metadata as? AlarmingMetadata,
                   metadata.alarmId == id {
                    // Stop the alarm
                    try await alarmManager.stop(alarm)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

                    // If repeating, reschedule for next occurrence
                    if !metadata.repeatDays.isEmpty {
                        let nextDate = calculateNextFireDate(
                            hour: metadata.hour,
                            minute: metadata.minute,
                            repeatDays: metadata.repeatDays
                        )

                        var nextMetadata = metadata
                        nextMetadata.isSnooze = false

                        let attributes = AlarmAttributes(metadata: nextMetadata)
                        let sound = resolveSound(metadata.soundId)

                        let nextConfig = AlarmConfiguration(
                            alarmDate: nextDate,
                            attributes: attributes,
                            sound: sound
                        )

                        let newAlarm = try await alarmManager.schedule(nextConfig)
                        alarmIdMap[newAlarm.id] = id
                    }
                    return
                }
            }
            break
        }
    }

    // MARK: - Observation

    func startObserving() {
        guard observationTask == nil else { return }

        observationTask = Task {
            for await alarms in alarmManager.alarmUpdates {
                for alarm in alarms {
                    guard let metadata = alarm.attributes.metadata as? AlarmingMetadata else {
                        continue
                    }

                    // Skip if we're currently canceling this alarm
                    if cancelingAlarms.contains(metadata.alarmId) {
                        continue
                    }

                    switch alarm.state {
                    case .alerting:
                        // Alarm is currently firing - emit JS event if we haven't already
                        if !alertedAlarms.contains(alarm.id) {
                            alertedAlarms.insert(alarm.id)
                            emitAlarmFired(alarm: alarm, metadata: metadata)
                        }

                    case .countdown:
                        // Alarm is scheduled/waiting OR was just snoozed - reset tracking
                        alertedAlarms.remove(alarm.id)

                    default:
                        break
                    }
                }
            }
        }
    }

    func stopObserving() {
        observationTask?.cancel()
        observationTask = nil
    }

    private func emitAlarmFired(alarm: Alarm<AlarmingMetadata>, metadata: AlarmingMetadata) {
        let event: [String: Any] = [
            "id": metadata.alarmId,
            "firedAt": Int64(Date().timeIntervalSince1970 * 1000),
            "isSnooze": metadata.isSnooze,
            "data": metadata.getCustomData() as Any
        ]

        onAlarmFired?(event)
    }
}
