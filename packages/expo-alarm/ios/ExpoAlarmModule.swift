import ExpoModulesCore
import AlarmKit

/**
 * Expo module that bridges AlarmKit to JavaScript.
 * Thin wrapper that delegates all logic to AlarmScheduler.
 */
public class ExpoAlarmModule: Module {
    public func definition() -> ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired")

        // Initialize scheduler and event forwarding
        OnCreate { [weak self] in
            NSLog("[ExpoAlarmModule] OnCreate starting")
            Task { @MainActor in
                NSLog("[ExpoAlarmModule] OnCreate Task starting on MainActor")
                AlarmScheduler.shared.onAlarmFired = { event in
                    self?.sendEvent("onAlarmFired", event)
                }
                AlarmScheduler.shared.startObserving()
                NSLog("[ExpoAlarmModule] OnCreate Task completed")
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
            NSLog("[ExpoAlarmModule] scheduleAlarm ENTRY with id: %@", config.id)
            do {
                try await AlarmScheduler.shared.scheduleAlarm(config)
                NSLog("[ExpoAlarmModule] scheduleAlarm SUCCESS for id: %@", config.id)
            } catch {
                NSLog("[ExpoAlarmModule] scheduleAlarm ERROR for id: %@, error: %@", config.id, error.localizedDescription)
                throw error
            }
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
            let snoozeKey = "com.alarming.snoozeCount.\(id)"
            UserDefaults.standard.removeObject(forKey: snoozeKey)
        }

        // Check if more snoozes are available for an alarm
        Function("canSnooze") { (id: String, maxSnoozes: Int) -> Bool in
            let snoozeKey = "com.alarming.snoozeCount.\(id)"
            let currentCount = UserDefaults.standard.integer(forKey: snoozeKey)
            return currentCount < maxSnoozes
        }

        // MARK: - Challenge State

        // Get pending challenge alarm ID (set by StopAlarmIntent)
        Function("getPendingChallengeAlarmId") { () -> String? in
            UserDefaults.standard.string(forKey: "com.alarming.pendingChallengeAlarmId")
        }

        // Get challenge start time (set by StopAlarmIntent)
        Function("getChallengeStartTime") { () -> Double? in
            let time = UserDefaults.standard.double(forKey: "com.alarming.challengeStartTime")
            return time > 0 ? time : nil
        }

        // Clear pending challenge state
        Function("clearChallengeState") {
            UserDefaults.standard.removeObject(forKey: "com.alarming.pendingChallengeAlarmId")
            UserDefaults.standard.removeObject(forKey: "com.alarming.challengeStartTime")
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
