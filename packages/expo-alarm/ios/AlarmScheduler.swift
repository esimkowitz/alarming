import Foundation
import AlarmKit
import ActivityKit
import SwiftUI
import AVFoundation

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

    /// Audio player for alarm sounds (uses media volume, not ringer volume)
    private var audioPlayer: AVAudioPlayer?

    /// Track which alarm UUID is currently playing audio
    private var playingAudioForAlarm: UUID?

    /// AVAudioEngine for keeping audio session alive in background
    private var audioEngine: AVAudioEngine?

    /// Track if our background audio session is active
    private var isBackgroundAudioSessionActive: Bool = false

    private init() {
        NSLog("[AlarmScheduler] Initializing...")
        // Restore persisted mappings first
        restoreMappings()
        configureAudioSession()
        // Initialize AVAudioEngine to keep audio session alive in background
        initializeBackgroundAudioSession()
        // Start observing immediately on init - don't wait for JS
        startObserving()
        NSLog("[AlarmScheduler] Observation started in init")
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

    // MARK: - Audio Session

    /// Configure audio session for background playback at media volume
    private func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            // Use .playback category for media volume (not ringer volume)
            // .mixWithOthers allows user's music to play alongside
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } catch {
            print("[AlarmScheduler] Failed to configure audio session: \(error)")
        }
    }

    /// Initialize AVAudioEngine to keep audio session alive in background.
    /// This is a proof-of-concept to test if an active audio session (without playing audio)
    /// allows the app to receive notification events while backgrounded.
    private func initializeBackgroundAudioSession() {
        NSLog("[AlarmScheduler] Initializing background audio session...")

        do {
            audioEngine = AVAudioEngine()

            guard let engine = audioEngine else {
                NSLog("[AlarmScheduler] Failed to create AVAudioEngine")
                return
            }

            // Connect a silent player node - AVAudioEngine requires at least one node
            let silentPlayer = AVAudioPlayerNode()
            engine.attach(silentPlayer)

            // Connect player to main mixer (required for engine to be valid)
            let format = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 2)
            engine.connect(silentPlayer, to: engine.mainMixerNode, format: format)

            // Prepare the engine (allocates resources)
            engine.prepare()

            // Start the engine - this keeps the audio session "active"
            try engine.start()

            isBackgroundAudioSessionActive = true
            NSLog("[AlarmScheduler] AVAudioEngine started - background audio session active")
        } catch {
            NSLog("[AlarmScheduler] Failed to start AVAudioEngine: \(error)")
            isBackgroundAudioSessionActive = false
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
            // Ensure audio session is active with playback category (media volume)
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)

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
            // Ensure audio session is active with playback category (media volume)
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)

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

    /// Check if running on simulator
    private var isSimulator: Bool {
        #if targetEnvironment(simulator)
        return true
        #else
        return false
        #endif
    }

    func scheduleAlarm(_ config: AlarmConfigRecord) async throws {
        NSLog("[AlarmScheduler] scheduleAlarm called for id: %@, soundId: %@, isSimulator: %@", config.id, config.soundId ?? "nil", isSimulator ? "YES" : "NO")

        // AlarmKit may not work on simulator - log a warning but don't fail
        if isSimulator {
            NSLog("[AlarmScheduler] WARNING: Running on simulator - AlarmKit may not work correctly")
        }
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

        // Create the alarm configuration with StopAlarmIntent and SnoozeAlarmIntent
        let stopIntent = StopAlarmIntent(alarmId: config.id)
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

        do {
            let alarm = try await alarmManager.schedule(
                id: newUUID,
                configuration: alarmConfig
            )

            // Track the mapping
            alarmIdMap[alarm.id] = config.id
            alarmSoundMap[alarm.id] = config.soundId ?? "bell"
            print("[AlarmScheduler] Successfully scheduled alarm \(config.id)")
        } catch {
            print("[AlarmScheduler] Failed to schedule alarm \(config.id): \(error)")
            print("[AlarmScheduler] Error details: \(String(describing: error))")
            throw error
        }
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
        // Always use silent sound for AlarmKit - our native AVAudioPlayer handles
        // the actual audio playback at media volume (not ringer volume).
        // This prevents AlarmKit from overriding our audio with ringer-volume sound.
        if Bundle.main.url(forResource: "silent", withExtension: "wav") != nil {
            print("[AlarmScheduler] Using silent.wav for AlarmKit (media volume audio handled separately)")
            return .named("silent.wav")
        }

        // Fallback to actual sound if silent.wav not found (shouldn't happen)
        guard let soundId = soundId else {
            print("[AlarmScheduler] No soundId provided and no silent.wav, using default")
            return .default
        }
        let name = soundId.replacingOccurrences(of: ".wav", with: "")
        if let url = Bundle.main.url(forResource: name, withExtension: "wav") {
            let soundName = soundId.hasSuffix(".wav") ? soundId : "\(soundId).wav"
            print("[AlarmScheduler] Found sound file at \(url), using: \(soundName)")
            return .named(soundName)
        }
        print("[AlarmScheduler] Sound file not found for '\(soundId)', using default")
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
        print("[AlarmScheduler] cancelAllAlarms called")
        for await alarms in alarmManager.alarmUpdates {
            print("[AlarmScheduler] Found \(alarms.count) alarms in AlarmKit")
            for alarm in alarms {
                // Cancel ALL alarms from AlarmKit, not just ones in our map
                // This handles orphaned alarms from previous app sessions
                let isTracked = alarmIdMap[alarm.id] != nil
                print("[AlarmScheduler] Cancelling alarm UUID \(alarm.id), tracked: \(isTracked), state: \(alarm.state)")
                if let alarmId = alarmIdMap[alarm.id] {
                    cancelingAlarms.insert(alarmId)
                }
                try? alarmManager.cancel(id: alarm.id)
                alarmIdMap.removeValue(forKey: alarm.id)
                alarmSoundMap.removeValue(forKey: alarm.id)
                alertedAlarms.remove(alarm.id)
            }
            break
        }
        cancelingAlarms.removeAll()
        print("[AlarmScheduler] cancelAllAlarms completed")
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
        // Find the alarm
        for await alarms in alarmManager.alarmUpdates {
            for alarm in alarms {
                if let alarmId = alarmIdMap[alarm.id], alarmId == id {
                    // Stop audio playback
                    if playingAudioForAlarm == alarm.id {
                        stopAlarmSound()
                    }

                    // Get original metadata to preserve settings
                    let originalSoundId = alarmSoundMap[alarm.id] ?? "bell"

                    // Check if more snoozes are allowed
                    let snoozeKey = "com.alarming.snoozeCount.\(id)"
                    let currentSnoozeCount = UserDefaults.standard.integer(forKey: snoozeKey)
                    let canSnoozeAgain = currentSnoozeCount < maxSnoozes

                    // Cancel current alarm
                    try alarmManager.cancel(id: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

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
                    // Stop audio playback
                    if playingAudioForAlarm == alarm.id {
                        stopAlarmSound()
                    }

                    // Cancel the alarm
                    try alarmManager.cancel(id: alarm.id)
                    alertedAlarms.remove(alarm.id)
                    alarmIdMap.removeValue(forKey: alarm.id)

                    // Reset snooze count when alarm is dismissed
                    SnoozeCountManager.resetSnoozeCount(for: id)

                    // Clear any pending challenge state
                    UserDefaults.standard.removeObject(forKey: "com.alarming.pendingChallengeAlarmId")
                    UserDefaults.standard.removeObject(forKey: "com.alarming.challengeStartTime")

                    // Note: For repeating alarms, AlarmKit should automatically
                    // reschedule them. If not, we'd need to store the original
                    // schedule config and reschedule manually.
                    return
                }
            }
            break
        }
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
