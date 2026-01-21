import Foundation
import AlarmKit
import ActivityKit
import SwiftUI

/// Type alias for cleaner code
typealias AlarmConfig = AlarmManager.AlarmConfiguration<AlarmingMetadata>
typealias AlarmSound = AlertConfiguration.AlertSound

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
    /// Persisted to UserDefaults to survive app termination
    private var alarmIdMap: [UUID: String] = [:] {
        didSet { persistMappings() }
    }

    /// Cache of alarm sound IDs (UUID -> soundId)
    /// Persisted to UserDefaults to survive app termination
    private var alarmSoundMap: [UUID: String] = [:] {
        didSet { persistMappings() }
    }

    private let mappingsKey = "com.alarming.alarmMappings"
    private let soundsKey = "com.alarming.alarmSounds"

    /// Track which alarms we've already emitted JS events for
    private var alertedAlarms: Set<UUID> = []

    /// Track alarms being canceled to avoid emitting events during cancellation
    private var cancelingAlarms: Set<String> = []

    /// Observation task for alarm updates
    private var observationTask: Task<Void, Never>?

    /// Callback for emitting events to JavaScript
    var onAlarmFired: (([String: Any]) -> Void)?

    /// Callback for when a challenge snooze is scheduled (user tapped Stop with challenge)
    var onChallengeStarted: (([String: Any]) -> Void)?

    /// Challenge snooze duration in seconds (fixed at 60s)
    private let challengeSnoozeDuration: TimeInterval = 60

    /// Track challenge snooze timestamps for debouncing
    private var challengeSnoozeTimestamps: [String: Date] = [:]

    private init() {
        print("[AlarmScheduler] Initializing...")
        // Restore persisted mappings first
        restoreMappings()
        // Start observing immediately on init - don't wait for JS
        startObserving()
        print("[AlarmScheduler] Observation started in init")
    }

    // MARK: - Persistence

    /// Persist alarm mappings to UserDefaults
    private func persistMappings() {
        let defaults = UserDefaults.standard

        // Convert UUID keys to strings for serialization
        let idMapStrings = Dictionary(uniqueKeysWithValues: alarmIdMap.map { ($0.key.uuidString, $0.value) })
        let soundMapStrings = Dictionary(uniqueKeysWithValues: alarmSoundMap.map { ($0.key.uuidString, $0.value) })

        defaults.set(idMapStrings, forKey: mappingsKey)
        defaults.set(soundMapStrings, forKey: soundsKey)
        print("[AlarmScheduler] Persisted \(alarmIdMap.count) alarm mappings")
    }

    /// Restore alarm mappings from UserDefaults
    private func restoreMappings() {
        let defaults = UserDefaults.standard

        if let idMapStrings = defaults.dictionary(forKey: mappingsKey) as? [String: String] {
            alarmIdMap = Dictionary(uniqueKeysWithValues: idMapStrings.compactMap { key, value in
                guard let uuid = UUID(uuidString: key) else { return nil }
                return (uuid, value)
            })
        }

        if let soundMapStrings = defaults.dictionary(forKey: soundsKey) as? [String: String] {
            alarmSoundMap = Dictionary(uniqueKeysWithValues: soundMapStrings.compactMap { key, value in
                guard let uuid = UUID(uuidString: key) else { return nil }
                return (uuid, value)
            })
        }

        print("[AlarmScheduler] Restored \(alarmIdMap.count) alarm mappings, \(alarmSoundMap.count) sound mappings")
    }

    // MARK: - Authorization

    func getAuthorizationStatus() -> String {
        switch alarmManager.authorizationState {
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
            let status = try await alarmManager.requestAuthorization()
            switch status {
            case .authorized:
                return "authorized"
            case .denied:
                return "denied"
            case .notDetermined:
                return "notDetermined"
            @unknown default:
                return "notDetermined"
            }
        } catch {
            return "denied"
        }
    }

    // MARK: - Scheduling

    func scheduleAlarm(_ config: AlarmConfigRecord) async throws {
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

        // Create alarm buttons
        let stopButton = AlarmButton(
            text: "Stop",
            textColor: .white,
            systemImageName: "stop.circle"
        )

        // Create alert presentation
        let alertPresentation = AlarmPresentation.Alert(
            title: LocalizedStringResource(stringLiteral: config.label ?? "Alarm"),
            stopButton: stopButton
        )

        // Create alarm attributes with our metadata
        let attributes = AlarmAttributes<AlarmingMetadata>(
            presentation: AlarmPresentation(alert: alertPresentation),
            metadata: metadata,
            tintColor: .blue
        )

        // Create schedule
        let schedule = createSchedule(
            hour: config.schedule.hour,
            minute: config.schedule.minute,
            repeatDays: config.schedule.repeatDays
        )

        // Resolve sound
        let sound = resolveSound(config.soundId)

        // Create the alarm configuration
        let alarmConfig = AlarmConfig.alarm(
            schedule: schedule,
            attributes: attributes,
            sound: sound
        )

        // Schedule with AlarmKit
        let alarm = try await alarmManager.schedule(
            id: UUID(),
            configuration: alarmConfig
        )

        // Track the mapping
        alarmIdMap[alarm.id] = config.id
        alarmSoundMap[alarm.id] = config.soundId ?? "bell"
    }

    private func createSchedule(hour: Int, minute: Int, repeatDays: [Int]) -> Alarm.Schedule {
        let time = Alarm.Schedule.Relative.Time(hour: hour, minute: minute)

        if repeatDays.isEmpty {
            // One-time alarm - use relative schedule without recurrence
            return .relative(Alarm.Schedule.Relative(time: time))
        } else {
            // Recurring alarm - convert our day format to AlarmKit's
            // Our format: 0=Sunday, 6=Saturday
            // AlarmKit uses Locale.Weekday
            let weekdays = repeatDays.compactMap { dayIndex -> Locale.Weekday? in
                switch dayIndex {
                case 0: return .sunday
                case 1: return .monday
                case 2: return .tuesday
                case 3: return .wednesday
                case 4: return .thursday
                case 5: return .friday
                case 6: return .saturday
                default: return nil
                }
            }

            let recurrence = Alarm.Schedule.Relative.Recurrence.weekly(weekdays)
            return .relative(Alarm.Schedule.Relative(time: time, repeats: recurrence))
        }
    }

    private func resolveSound(_ soundId: String?) -> AlarmSound {
        // Use AlarmKit's native audio playback (plays at ringer volume)
        guard let soundId = soundId else { return .default }
        let name = soundId.replacingOccurrences(of: ".wav", with: "")
        if Bundle.main.url(forResource: name, withExtension: "wav") != nil {
            return .named(soundId.hasSuffix(".wav") ? soundId : "\(soundId).wav")
        }
        return .default
    }

    // MARK: - Cancellation

    func cancelAlarm(_ id: String) async throws {
        cancelingAlarms.insert(id)
        defer { cancelingAlarms.remove(id) }

        // Find the AlarmKit alarm with this ID
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    try alarmManager.cancel(id: alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)
                    alarmSoundMap.removeValue(forKey: alarm.id)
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
                if let alarmId = alarmIdMap[alarm.id] {
                    cancelingAlarms.insert(alarmId)
                    try? alarmManager.cancel(id: alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)
                    alarmSoundMap.removeValue(forKey: alarm.id)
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
                if let alarmId = alarmIdMap[alarm.id] {
                    result.append(alarmToMap(alarm, alarmId: alarmId))
                }
            }
            break
        }

        return result
    }

    func getScheduledAlarm(_ id: String) async -> [String: Any]? {
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    return alarmToMap(alarm, alarmId: alarmId)
                }
            }
            break
        }
        return nil
    }

    private func alarmToMap(_ alarm: Alarm, alarmId: String) -> [String: Any] {
        // Note: We store schedule info in our alarmIdMap or need to retrieve from metadata
        // For now, return basic info
        return [
            "id": alarmId,
            "nextFireDate": NSNull() // AlarmKit doesn't expose this directly
        ]
    }

    // MARK: - Snooze / Dismiss

    func snoozeAlarm(_ id: String, durationMinutes: Int) async throws {
        // Find the alarm
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    // Cancel current alarm (AlarmKit stops audio automatically)
                    try alarmManager.cancel(id: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

                    // Schedule a timer for snooze duration
                    let stopButton = AlarmButton(
                        text: "Stop",
                        textColor: .white,
                        systemImageName: "stop.circle"
                    )

                    let alertPresentation = AlarmPresentation.Alert(
                        title: LocalizedStringResource(stringLiteral: "Snoozed Alarm"),
                        stopButton: stopButton
                    )

                    // Create snooze metadata
                    let metadata = AlarmingMetadata(
                        alarmId: id,
                        isSnooze: true
                    )

                    let attributes = AlarmAttributes<AlarmingMetadata>(
                        presentation: AlarmPresentation(alert: alertPresentation),
                        metadata: metadata,
                        tintColor: .blue
                    )

                    // Use timer for snooze (countdown from now)
                    let snoozeConfig = AlarmConfig.timer(
                        duration: TimeInterval(durationMinutes * 60),
                        attributes: attributes
                    )

                    let newAlarm = try await alarmManager.schedule(
                        id: UUID(),
                        configuration: snoozeConfig
                    )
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
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    // Cancel the alarm (AlarmKit stops audio automatically)
                    try alarmManager.cancel(id: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

                    // Note: For repeating alarms, AlarmKit should automatically
                    // reschedule them. If not, we'd need to store the original
                    // schedule config and reschedule manually.
                    return
                }
            }
            break
        }
    }

    // MARK: - Challenge-Aware Stop

    /// Stop alarm with challenge awareness.
    /// - If hasChallenge is true: Schedule a 60s "challenge snooze" and emit onChallengeStarted
    /// - If hasChallenge is false: Dismiss the alarm immediately
    func stopAlarm(_ id: String, hasChallenge: Bool) async throws {
        if hasChallenge {
            // Schedule 60s challenge snooze
            try await scheduleChallengeSnooze(id)

            // Emit event to JS to show challenge screen
            let event: [String: Any] = [
                "alarmId": id,
                "deadline": Int64((Date().timeIntervalSince1970 + challengeSnoozeDuration) * 1000)
            ]
            onChallengeStarted?(event)
        } else {
            // No challenge - dismiss immediately
            try await dismissAlarm(id)
        }
    }

    /// Schedule a 60-second challenge snooze timer
    private func scheduleChallengeSnooze(_ id: String) async throws {
        // Find and cancel the current alarm
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    // Cancel current alarm
                    try alarmManager.cancel(id: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

                    // Schedule challenge snooze timer
                    let stopButton = AlarmButton(
                        text: "Stop",
                        textColor: .white,
                        systemImageName: "stop.circle"
                    )

                    let alertPresentation = AlarmPresentation.Alert(
                        title: LocalizedStringResource(stringLiteral: "Complete Challenge"),
                        stopButton: stopButton
                    )

                    let metadata = AlarmingMetadata(
                        alarmId: id,
                        isSnooze: true // Treated as snooze for re-ring purposes
                    )

                    let attributes = AlarmAttributes<AlarmingMetadata>(
                        presentation: AlarmPresentation(alert: alertPresentation),
                        metadata: metadata,
                        tintColor: .orange // Orange to indicate challenge mode
                    )

                    let challengeConfig = AlarmConfig.timer(
                        duration: challengeSnoozeDuration,
                        attributes: attributes
                    )

                    let newAlarm = try await alarmManager.schedule(
                        id: UUID(),
                        configuration: challengeConfig
                    )
                    alarmIdMap[newAlarm.id] = id
                    challengeSnoozeTimestamps[id] = Date()
                    return
                }
            }
            break
        }
    }

    /// Extend the challenge deadline by rescheduling the 60s timer.
    /// Includes debouncing: only reschedules if >5 seconds remain on current timer.
    func extendChallengeDeadline(_ id: String) async throws {
        // Check debounce - only extend if it's been at least 2 seconds since last extension
        if let lastExtension = challengeSnoozeTimestamps[id] {
            let elapsed = Date().timeIntervalSince(lastExtension)
            if elapsed < 2 {
                print("[AlarmScheduler] Debouncing extendChallengeDeadline - only \(elapsed)s since last extension")
                return
            }
        }

        // Reschedule the challenge snooze
        try await scheduleChallengeSnooze(id)
    }

    // MARK: - Observation

    func startObserving() {
        guard observationTask == nil else {
            print("[AlarmScheduler] Already observing, skipping startObserving()")
            return
        }

        print("[AlarmScheduler] Starting observation task...")
        observationTask = Task {
            print("[AlarmScheduler] Observation task started, waiting for alarmUpdates...")
            for await alarms in alarmManager.alarmUpdates {
                print("[AlarmScheduler] Received \(alarms.count) alarm update(s)")
                for alarm in alarms {
                    print("[AlarmScheduler] Alarm \(alarm.id) state: \(alarm.state)")
                    guard let alarmId = alarmIdMap[alarm.id] else {
                        print("[AlarmScheduler] Alarm \(alarm.id) not in our map, skipping")
                        continue
                    }

                    // Skip if we're currently canceling this alarm
                    if cancelingAlarms.contains(alarmId) {
                        continue
                    }

                    switch alarm.state {
                    case .alerting:
                        // Alarm is currently firing - AlarmKit handles audio natively
                        if !alertedAlarms.contains(alarm.id) {
                            alertedAlarms.insert(alarm.id)
                            // Emit JS event
                            emitAlarmFired(alarmId: alarmId)
                        }

                    case .countdown:
                        // Alarm is scheduled/waiting OR was just snoozed
                        alertedAlarms.remove(alarm.id)

                    default:
                        // Alarm dismissed or other state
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

    private func emitAlarmFired(alarmId: String) {
        let event: [String: Any] = [
            "id": alarmId,
            "firedAt": Int64(Date().timeIntervalSince1970 * 1000),
            "isSnooze": false,
            "data": NSNull()
        ]

        onAlarmFired?(event)
    }
}
