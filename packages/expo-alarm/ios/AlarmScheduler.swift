import Foundation
import AlarmKit
import ActivityKit
import SwiftUI
import AVFoundation
import AppIntents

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
    private var alarmIdMap: [UUID: String] = [:]

    /// Cache of alarm sound IDs (UUID -> soundId)
    /// Persisted to UserDefaults to survive app termination
    private var alarmSoundMap: [UUID: String] = [:]

    /// Reverse index for O(1) lookups (our alarm ID -> UUID)
    /// Derived from alarmIdMap, also persisted
    private var appIdToUUID: [String: UUID] = [:]

    private let mappingsKey = "com.alarming.alarmMappings"
    private let soundsKey = "com.alarming.alarmSounds"
    private let reverseIndexKey = "com.alarming.reverseIndex"

    /// Flag to batch persistence (avoid writing to UserDefaults on every change)
    private var needsPersistence = false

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

    /// Audio player for alarm sounds (uses media volume, not ringer volume)
    private var audioPlayer: AVAudioPlayer?

    /// Track which alarm UUID is currently playing audio
    private var playingAudioForAlarm: UUID?

    private init() {
        NSLog("[AlarmScheduler] Initializing...")
        // Restore persisted mappings first
        restoreMappings()
        configureAudioSession()
        // Start observing immediately on init - don't wait for JS
        startObserving()
        NSLog("[AlarmScheduler] Observation started in init")
    }

    // MARK: - Audio Session

    /// Configure audio session for background playback at media volume
    private func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            // Use .playback category for media volume (not ringer volume)
            try session.setCategory(.playback, mode: .default, options: [])
            try session.setActive(true)
        } catch {
            print("[AlarmScheduler] Failed to configure audio session: \(error)")
        }
    }

    /// Play alarm sound for a given alarm
    private func playAlarmSound(alarmUUID: UUID) {
        // Don't play if already playing for this alarm
        guard playingAudioForAlarm != alarmUUID else { return }

        // Get soundId from our cache
        let soundId = alarmSoundMap[alarmUUID] ?? "bell"
        let soundFileName = soundId.hasSuffix(".wav") ? soundId : "\(soundId).wav"

        // Find sound file in bundle
        guard let soundURL = Bundle.main.url(forResource: soundFileName.replacingOccurrences(of: ".wav", with: ""), withExtension: "wav") else {
            print("[AlarmScheduler] Sound file not found: \(soundFileName)")
            return
        }

        do {
            // Ensure audio session is active
            try AVAudioSession.sharedInstance().setActive(true)

            // Create and configure player
            audioPlayer = try AVAudioPlayer(contentsOf: soundURL)
            audioPlayer?.numberOfLoops = -1  // Loop indefinitely
            audioPlayer?.prepareToPlay()
            audioPlayer?.play()

            playingAudioForAlarm = alarmUUID
            print("[AlarmScheduler] Playing alarm sound: \(soundFileName)")
        } catch {
            print("[AlarmScheduler] Failed to play alarm sound: \(error)")
        }
    }

    /// Stop the currently playing alarm sound
    func stopAlarmSound() {
        audioPlayer?.stop()
        audioPlayer = nil
        playingAudioForAlarm = nil
    }

    /// Play alarm sound by soundId at specified volume (for JS calls)
    /// This uses AVFoundation with .playback category for media volume
    func playSound(soundId: String, volume: Float) {
        let soundFileName = soundId.hasSuffix(".wav") ? soundId : "\(soundId).wav"

        guard let soundURL = Bundle.main.url(forResource: soundFileName.replacingOccurrences(of: ".wav", with: ""), withExtension: "wav") else {
            print("[AlarmScheduler] Sound file not found: \(soundFileName)")
            return
        }

        do {
            // Ensure audio session is configured for media volume
            configureAudioSession()
            try AVAudioSession.sharedInstance().setActive(true)

            // Stop any existing playback
            stopAlarmSound()

            // Create and configure player
            audioPlayer = try AVAudioPlayer(contentsOf: soundURL)
            audioPlayer?.numberOfLoops = -1  // Loop indefinitely
            audioPlayer?.volume = volume
            audioPlayer?.prepareToPlay()
            audioPlayer?.play()

            print("[AlarmScheduler] Playing sound at media volume: \(soundFileName), volume: \(volume)")
        } catch {
            print("[AlarmScheduler] Failed to play sound: \(error)")
        }
    }

    // MARK: - Persistence

    /// Mark mappings as dirty and schedule a batched persist
    /// This avoids writing to UserDefaults on every single change
    private func markDirty() {
        guard !needsPersistence else { return }
        needsPersistence = true
        Task { @MainActor in
            // Debounce: wait 100ms before persisting
            try? await Task.sleep(for: .milliseconds(100))
            guard self.needsPersistence else { return }
            self.persistMappings()
            self.needsPersistence = false
        }
    }

    /// Force immediate persistence (call when app is about to background)
    func flushPersistence() {
        guard needsPersistence else { return }
        persistMappings()
        needsPersistence = false
    }

    /// Persist alarm mappings to UserDefaults
    private func persistMappings() {
        let defaults = UserDefaults.standard

        // Convert UUID keys to strings for serialization
        let idMapStrings = Dictionary(uniqueKeysWithValues: alarmIdMap.map { ($0.key.uuidString, $0.value) })
        let soundMapStrings = Dictionary(uniqueKeysWithValues: alarmSoundMap.map { ($0.key.uuidString, $0.value) })
        // Reverse index: app ID -> UUID string
        let reverseIndexStrings = Dictionary(uniqueKeysWithValues: appIdToUUID.map { ($0.key, $0.value.uuidString) })

        defaults.set(idMapStrings, forKey: mappingsKey)
        defaults.set(soundMapStrings, forKey: soundsKey)
        defaults.set(reverseIndexStrings, forKey: reverseIndexKey)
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

        // Restore reverse index, or rebuild from alarmIdMap
        // Use explicit loop to handle potential duplicates (keep the last value)
        if let reverseIndexStrings = defaults.dictionary(forKey: reverseIndexKey) as? [String: String] {
            appIdToUUID = [:]
            for (key, value) in reverseIndexStrings {
                guard let uuid = UUID(uuidString: value) else { continue }
                appIdToUUID[key] = uuid
            }
        } else {
            // Rebuild reverse index from alarmIdMap (migration for existing users)
            // Use explicit loop to handle duplicates - if multiple UUIDs map to same alarmId,
            // keep the last one (which is likely the most recent)
            appIdToUUID = [:]
            for (uuid, alarmId) in alarmIdMap {
                appIdToUUID[alarmId] = uuid
            }
        }

        print("[AlarmScheduler] Restored \(alarmIdMap.count) alarm mappings, \(alarmSoundMap.count) sound mappings, \(appIdToUUID.count) reverse index entries")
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
        let snoozeEnabled = config.snoozeEnabled ?? true
        let snoozeDurationMinutes = config.snoozeDurationMinutes ?? 10
        let maxSnoozes = config.maxSnoozes ?? 3

        let metadata = AlarmingMetadata(
            alarmId: config.id,
            label: config.label,
            soundId: config.soundId,
            snoozeEnabled: snoozeEnabled,
            snoozeDurationMinutes: snoozeDurationMinutes,
            maxSnoozes: maxSnoozes,
            customData: config.data,
            isSnooze: false,
            hour: config.schedule.hour,
            minute: config.schedule.minute,
            repeatDays: config.schedule.repeatDays
        )

        // Reset snooze count when scheduling a new alarm
        SnoozeCountManager.resetSnoozeCount(for: config.id)

        // Create alarm buttons
        let stopButton = AlarmButton(
            text: "Stop",
            textColor: .white,
            systemImageName: "stop.circle"
        )

        let snoozeButton = AlarmButton(
            text: "Snooze",
            textColor: .white,
            systemImageName: "moon.zzz"
        )

        // Create alert presentation with both Stop and Snooze buttons
        // IMPORTANT: secondaryButtonBehavior is REQUIRED when using secondaryButton
        // .countdown = built-in snooze (system handles it automatically)
        // .custom = execute our SnoozeAlarmIntent (allows custom duration, snooze tracking)
        let alertPresentation: AlarmPresentation.Alert
        if snoozeEnabled {
            alertPresentation = AlarmPresentation.Alert(
                title: LocalizedStringResource(stringLiteral: config.label ?? "Alarm"),
                stopButton: stopButton,
                secondaryButton: snoozeButton,
                secondaryButtonBehavior: .custom  // Execute our SnoozeAlarmIntent
            )
        } else {
            alertPresentation = AlarmPresentation.Alert(
                title: LocalizedStringResource(stringLiteral: config.label ?? "Alarm"),
                stopButton: stopButton
            )
        }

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

        // Create the alarm configuration with appropriate stop intent and SnoozeAlarmIntent
        // Choose stop intent based on whether alarm has a challenge configured
        let hasChallenge = config.challengeType != nil && config.challengeType != "none"
        let stopIntent: any LiveActivityIntent = hasChallenge
            ? StopAlarmWithChallengeIntent(alarmId: config.id)
            : StopAlarmNoChallengeIntent(alarmId: config.id)
        let snoozeIntent = SnoozeAlarmIntent(alarmId: config.id)

        let alarmConfig: AlarmConfig
        if snoozeEnabled {
            alarmConfig = AlarmConfig.alarm(
                schedule: schedule,
                attributes: attributes,
                stopIntent: stopIntent,
                secondaryIntent: snoozeIntent,
                sound: sound
            )
        } else {
            alarmConfig = AlarmConfig.alarm(
                schedule: schedule,
                attributes: attributes,
                stopIntent: stopIntent,
                sound: sound
            )
        }

        // Schedule with AlarmKit
        let newUUID = UUID()
        print("[AlarmScheduler] Scheduling alarm \(config.id) with UUID \(newUUID), hour: \(config.schedule.hour), minute: \(config.schedule.minute)")

        let alarm = try await alarmManager.schedule(
            id: newUUID,
            configuration: alarmConfig
        )

        // Track the mappings (including reverse index for O(1) lookups)
        alarmIdMap[alarm.id] = config.id
        alarmSoundMap[alarm.id] = config.soundId ?? "bell"
        appIdToUUID[config.id] = alarm.id
        markDirty()
        print("[AlarmScheduler] Successfully scheduled alarm \(config.id)")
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

        // O(1) lookup using reverse index
        guard let uuid = appIdToUUID[id] else {
            print("[AlarmScheduler] cancelAlarm: No UUID found for alarm \(id)")
            return
        }

        try alarmManager.cancel(id: uuid)
        alarmIdMap.removeValue(forKey: uuid)
        alarmSoundMap.removeValue(forKey: uuid)
        appIdToUUID.removeValue(forKey: id)
        alertedAlarms.remove(uuid)
        markDirty()
    }

    func cancelAllAlarms() async {
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id] {
                    cancelingAlarms.insert(alarmId)
                    try? alarmManager.cancel(id: alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)
                    alarmSoundMap.removeValue(forKey: alarm.id)
                    appIdToUUID.removeValue(forKey: alarmId)
                    alertedAlarms.remove(alarm.id)
                }
            }
            break
        }
        cancelingAlarms.removeAll()
        markDirty()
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

    func snoozeAlarm(_ id: String, durationMinutes: Int, maxSnoozes: Int = 3) async throws {
        // O(1) lookup using reverse index
        guard let uuid = appIdToUUID[id] else {
            print("[AlarmScheduler] snoozeAlarm: No UUID found for alarm \(id)")
            return
        }

        // Stop audio playback if this alarm is playing
        if playingAudioForAlarm == uuid {
            stopAlarmSound()
        }

        // Get original metadata to preserve settings
        let originalSoundId = alarmSoundMap[uuid] ?? "bell"

        // Check if more snoozes are allowed
        let currentSnoozeCount = SnoozeCountManager.getSnoozeCount(for: id)
        let canSnoozeAgain = currentSnoozeCount < maxSnoozes

        // Cancel current alarm
        try alarmManager.cancel(id: uuid)
        alertedAlarms.remove(uuid)
        alarmIdMap.removeValue(forKey: uuid)
        alarmSoundMap.removeValue(forKey: uuid)
        appIdToUUID.removeValue(forKey: id)

        // Schedule a timer for snooze duration
        let stopButton = AlarmButton(
            text: "Stop",
            textColor: .white,
            systemImageName: "stop.circle"
        )

        let snoozeButton = AlarmButton(
            text: "Snooze",
            textColor: .white,
            systemImageName: "moon.zzz"
        )

        // Create alert presentation with snooze button if more snoozes available
        // IMPORTANT: secondaryButtonBehavior is REQUIRED when using secondaryButton
        let alertPresentation: AlarmPresentation.Alert
        if canSnoozeAgain {
            alertPresentation = AlarmPresentation.Alert(
                title: LocalizedStringResource(stringLiteral: "Snoozed Alarm"),
                stopButton: stopButton,
                secondaryButton: snoozeButton,
                secondaryButtonBehavior: .custom
            )
        } else {
            alertPresentation = AlarmPresentation.Alert(
                title: LocalizedStringResource(stringLiteral: "Snoozed Alarm"),
                stopButton: stopButton
            )
        }

        // Create snooze metadata preserving settings
        let metadata = AlarmingMetadata(
            alarmId: id,
            soundId: originalSoundId,
            snoozeEnabled: true,
            snoozeDurationMinutes: durationMinutes,
            maxSnoozes: maxSnoozes,
            isSnooze: true
        )

        let attributes = AlarmAttributes<AlarmingMetadata>(
            presentation: AlarmPresentation(alert: alertPresentation),
            metadata: metadata,
            tintColor: .blue
        )

        // Create intents
        let stopIntent = StopAlarmIntent(alarmId: id)
        let snoozeIntent = SnoozeAlarmIntent(alarmId: id)

        // Use timer for snooze (countdown from now)
        // IMPORTANT: When using .custom behavior, we MUST provide secondaryIntent
        let snoozeConfig: AlarmConfig
        if canSnoozeAgain {
            snoozeConfig = AlarmConfig.timer(
                duration: TimeInterval(durationMinutes * 60),
                attributes: attributes,
                stopIntent: stopIntent,
                secondaryIntent: snoozeIntent
            )
        } else {
            snoozeConfig = AlarmConfig.timer(
                duration: TimeInterval(durationMinutes * 60),
                attributes: attributes,
                stopIntent: stopIntent
            )
        }

        let newAlarm = try await alarmManager.schedule(
            id: UUID(),
            configuration: snoozeConfig
        )
        alarmIdMap[newAlarm.id] = id
        alarmSoundMap[newAlarm.id] = originalSoundId
        appIdToUUID[id] = newAlarm.id
        markDirty()
    }

    func dismissAlarm(_ id: String) async throws {
        // O(1) lookup using reverse index
        guard let uuid = appIdToUUID[id] else {
            print("[AlarmScheduler] dismissAlarm: No UUID found for alarm \(id)")
            return
        }

        // Stop audio playback if this alarm is playing
        if playingAudioForAlarm == uuid {
            stopAlarmSound()
        }

        // Cancel the alarm
        try alarmManager.cancel(id: uuid)
        alertedAlarms.remove(uuid)
        alarmIdMap.removeValue(forKey: uuid)
        alarmSoundMap.removeValue(forKey: uuid)
        appIdToUUID.removeValue(forKey: id)

        // Reset snooze count when alarm is dismissed
        SnoozeCountManager.resetSnoozeCount(for: id)

        // Clean up challenge snooze timestamp (prevent memory leak)
        challengeSnoozeTimestamps.removeValue(forKey: id)

        // Clear any pending challenge state (use App Group shared defaults)
        let sharedDefaults = UserDefaults(suiteName: "group.app.alarming")
        sharedDefaults?.removeObject(forKey: "com.alarming.pendingChallengeAlarmId")
        sharedDefaults?.removeObject(forKey: "com.alarming.challengeStartTime")

        markDirty()

        // Note: For repeating alarms, AlarmKit should automatically
        // reschedule them. If not, we'd need to store the original
        // schedule config and reschedule manually.
    }

    // MARK: - Challenge-Aware Stop

    /// Stop alarm with challenge awareness.
    /// - If hasChallenge is true: Emit onChallengeStarted event (JS will schedule the challenge snooze)
    /// - If hasChallenge is false: Dismiss the alarm immediately
    func stopAlarm(_ id: String, hasChallenge: Bool) async throws {
        if hasChallenge {
            // Stop any playing audio - JS will start the challenge flow
            stopAlarmSound()

            // Emit event to JS to show challenge screen
            // JS will call scheduleChallengeSnooze with the alarm's soundId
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

    /// Schedule a 60-second challenge snooze timer.
    /// Called from JS with the soundId passed directly - no need to look up existing alarms.
    func scheduleChallengeSnooze(_ id: String, soundId: String) async throws {
        print("[AlarmScheduler] scheduleChallengeSnooze called for alarm \(id), soundId: \(soundId)")

        // Cancel any existing challenge snooze for this alarm using O(1) lookup
        if let uuid = appIdToUUID[id] {
            try alarmManager.cancel(id: uuid)
            alertedAlarms.remove(uuid)
            alarmIdMap.removeValue(forKey: uuid)
            alarmSoundMap.removeValue(forKey: uuid)
            appIdToUUID.removeValue(forKey: id)
            print("[AlarmScheduler] Cancelled existing alarm \(uuid)")
        }

        // Stop any playing audio
        stopAlarmSound()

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

        let stopIntent = StopAlarmIntent(alarmId: id)

        let challengeConfig = AlarmConfig.timer(
            duration: challengeSnoozeDuration,
            attributes: attributes,
            stopIntent: stopIntent
        )

        let newAlarm = try await alarmManager.schedule(
            id: UUID(),
            configuration: challengeConfig
        )
        alarmIdMap[newAlarm.id] = id
        alarmSoundMap[newAlarm.id] = soundId
        appIdToUUID[id] = newAlarm.id
        challengeSnoozeTimestamps[id] = Date()
        markDirty()
        print("[AlarmScheduler] Scheduled challenge snooze timer: \(newAlarm.id) for \(challengeSnoozeDuration)s, state: \(newAlarm.state)")
    }

    /// Extend the challenge deadline by rescheduling the 60s timer.
    /// Includes debouncing: only reschedules if >2 seconds since last extension.
    func extendChallengeDeadline(_ id: String) async throws {
        // Check debounce - only extend if it's been at least 2 seconds since last extension
        if let lastExtension = challengeSnoozeTimestamps[id] {
            let elapsed = Date().timeIntervalSince(lastExtension)
            if elapsed < 2 {
                print("[AlarmScheduler] Debouncing extendChallengeDeadline - only \(elapsed)s since last extension")
                return
            }
        }

        // O(1) lookup for soundId using reverse index
        let soundId: String
        if let uuid = appIdToUUID[id] {
            soundId = alarmSoundMap[uuid] ?? "bell"
        } else {
            soundId = "bell"
        }

        // Reschedule the challenge snooze with the same soundId
        try await scheduleChallengeSnooze(id, soundId: soundId)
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
                        // Alarm is currently firing
                        if !alertedAlarms.contains(alarm.id) {
                            alertedAlarms.insert(alarm.id)
                            // Play alarm sound using AVFoundation (media volume)
                            playAlarmSound(alarmUUID: alarm.id)
                            // Emit JS event
                            emitAlarmFired(alarmId: alarmId)
                        }

                    case .countdown:
                        // Alarm is scheduled/waiting OR was just snoozed
                        // Stop audio if this alarm was playing
                        if playingAudioForAlarm == alarm.id {
                            stopAlarmSound()
                        }
                        alertedAlarms.remove(alarm.id)

                    default:
                        // Alarm dismissed or other state - stop audio
                        if playingAudioForAlarm == alarm.id {
                            stopAlarmSound()
                        }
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
