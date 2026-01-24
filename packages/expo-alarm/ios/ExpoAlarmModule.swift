import ExpoModulesCore
import AlarmKit

/**
 * Expo module that bridges AlarmKit to JavaScript.
 * Thin wrapper that delegates all logic to AlarmScheduler.
 */
public class ExpoAlarmModule: Module {
    public func definition() -> ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired", "onChallengeStarted")

        // Initialize scheduler and event forwarding
        OnCreate {
            Task { @MainActor in
                AlarmScheduler.shared.onAlarmFired = { [weak self] event in
                    self?.sendEvent("onAlarmFired", event)
                }
                AlarmScheduler.shared.onChallengeStarted = { [weak self] event in
                    self?.sendEvent("onChallengeStarted", event)
                }
                AlarmScheduler.shared.startObserving()
            }
        }

        OnDestroy {
            Task { @MainActor in
                AlarmScheduler.shared.stopObserving()
            }
        }

        // MARK: - Authorization

        AsyncFunction("getAuthorizationStatus") { () -> String in
            await MainActor.run {
                AlarmScheduler.shared.getAuthorizationStatus()
            }
        }

        AsyncFunction("requestAuthorization") { () -> String in
            await AlarmScheduler.shared.requestAuthorization()
        }

        // MARK: - Alarm Management

        AsyncFunction("scheduleAlarm") { (config: AlarmConfigRecord) in
            try await AlarmScheduler.shared.scheduleAlarm(config)
        }

        AsyncFunction("cancelAlarm") { (id: String) in
            try await AlarmScheduler.shared.cancelAlarm(id)
        }

        AsyncFunction("cancelAllAlarms") {
            await AlarmScheduler.shared.cancelAllAlarms()
        }

        AsyncFunction("getScheduledAlarms") { () -> [[String: Any]] in
            await AlarmScheduler.shared.getScheduledAlarms()
        }

        AsyncFunction("getScheduledAlarm") { (id: String) -> [String: Any]? in
            await AlarmScheduler.shared.getScheduledAlarm(id)
        }

        // MARK: - Snooze / Dismiss

        AsyncFunction("snoozeAlarm") { (id: String, durationMinutes: Int) in
            try await AlarmScheduler.shared.snoozeAlarm(id, durationMinutes: durationMinutes)
        }

        AsyncFunction("dismissAlarm") { (id: String) in
            try await AlarmScheduler.shared.dismissAlarm(id)
        }

        // MARK: - Challenge-Aware Stop

        AsyncFunction("stopAlarm") { (id: String, hasChallenge: Bool) in
            try await AlarmScheduler.shared.stopAlarm(id, hasChallenge: hasChallenge)
        }

        AsyncFunction("extendChallengeDeadline") { (id: String) in
            try await AlarmScheduler.shared.extendChallengeDeadline(id)
        }

        AsyncFunction("scheduleChallengeSnooze") { (id: String, soundId: String) in
            try await AlarmScheduler.shared.scheduleChallengeSnooze(id, soundId: soundId)
        }

        // MARK: - Audio Control

        // Stop native audio playback (for when JS needs to stop alarm sound)
        Function("stopAlarmSound") {
            Task { @MainActor in
                AlarmScheduler.shared.stopAlarmSound()
            }
        }

        // Play alarm sound at media volume (bypasses expo-audio's ringer volume issue)
        Function("playAlarmSound") { (soundId: String, volume: Double) in
            Task { @MainActor in
                AlarmScheduler.shared.playSound(soundId: soundId, volume: Float(volume))
            }
        }

        // MARK: - Snooze Count Management

        // Reset snooze count for an alarm (call when alarm is fully dismissed)
        Function("resetSnoozeCount") { (id: String) in
            SnoozeCountManager.resetSnoozeCount(for: id)
        }

        // Check if more snoozes are available for an alarm
        Function("canSnooze") { (id: String, maxSnoozes: Int) -> Bool in
            SnoozeCountManager.canSnooze(alarmId: id, maxSnoozes: maxSnoozes)
        }

        // MARK: - Challenge State
        // These use App Group shared UserDefaults so intents can communicate with the main app

        // Get pending challenge alarm ID (set by StopAlarmIntent)
        Function("getPendingChallengeAlarmId") { () -> String? in
            let sharedDefaults = UserDefaults(suiteName: "group.app.alarming")
            let value = sharedDefaults?.string(forKey: "com.alarming.pendingChallengeAlarmId")
            print("[ExpoAlarmModule] getPendingChallengeAlarmId: \(value ?? "nil"), sharedDefaults exists: \(sharedDefaults != nil)")
            return value
        }

        // Get challenge start time (set by StopAlarmIntent)
        Function("getChallengeStartTime") { () -> Double? in
            let sharedDefaults = UserDefaults(suiteName: "group.app.alarming")
            let time = sharedDefaults?.double(forKey: "com.alarming.challengeStartTime") ?? 0
            return time > 0 ? time : nil
        }

        // Clear pending challenge state
        Function("clearChallengeState") {
            let sharedDefaults = UserDefaults(suiteName: "group.app.alarming")
            sharedDefaults?.removeObject(forKey: "com.alarming.pendingChallengeAlarmId")
            sharedDefaults?.removeObject(forKey: "com.alarming.challengeStartTime")
            sharedDefaults?.synchronize()
        }

        // MARK: - Debug: Check if snooze intent ran

        // Get last snooze intent run time (for debugging)
        Function("getSnoozeIntentLastRun") { () -> [String: Any]? in
            let time = UserDefaults.standard.double(forKey: "com.alarming.snoozeIntentLastRun")
            let alarmId = UserDefaults.standard.string(forKey: "com.alarming.snoozeIntentLastAlarmId")
            if time > 0 {
                return [
                    "timestamp": time,
                    "alarmId": alarmId ?? ""
                ]
            }
            return nil
        }
    }
}

/**
 * Singleton to allow external code to emit events to JavaScript.
 * Mirrors the Android AlarmEventEmitter pattern.
 */
public enum AlarmEventEmitter {
    private static weak var module: ExpoAlarmModule?

    static func initialize(_ module: ExpoAlarmModule) {
        self.module = module
    }

    public static func emit(_ event: [String: Any]) {
        module?.sendEvent("onAlarmFired", event)
    }
}
