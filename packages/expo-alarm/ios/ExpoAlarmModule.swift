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
