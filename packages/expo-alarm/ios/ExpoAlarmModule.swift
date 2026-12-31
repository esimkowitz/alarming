import AlarmKit
import ExpoModulesCore
import UserNotifications

/// Connects JavaScript to `AlarmEngine`, which does all the work.
public class ExpoAlarmModule: Module {
    public func definition() -> ModuleDefinition {
        Name("ExpoAlarm")

        Events("onSessionChange", "onOutsideChange")

        OnCreate { [weak self] in
            Task { @MainActor in
                AlarmEngine.shared.onSessionChange = { [weak self] session in
                    self?.sendEvent("onSessionChange", ["session": session?.dictionary as Any])
                }
                AlarmEngine.shared.onOutsideChange = { [weak self] in self?.sendEvent("onOutsideChange", [:]) }
            }
        }

        AsyncFunction("getAuthorizationStatus") { () -> String in
            await AlarmEngine.shared.authorization.name
        }

        AsyncFunction("requestAuthorization") { () -> String in
            try await AlarmEngine.shared.requestAuthorization().name
        }

        AsyncFunction("getScreenAccess") { () -> String in
            await AlarmEngine.shared.noticeAuthorization.name
        }

        AsyncFunction("requestScreenAccess") { () -> String in
            try await AlarmEngine.shared.requestNoticeAuthorization().name
        }

        AsyncFunction("scheduleAlarm") { (config: AlarmConfigRecord) in
            try await AlarmEngine.shared.save(config.entry)
        }

        AsyncFunction("cancelAlarm") { (id: String) in
            try await AlarmEngine.shared.remove(id)
        }

        AsyncFunction("syncAlarms") { (configs: [AlarmConfigRecord]) -> [String] in
            try await AlarmEngine.shared.sync(configs.map(\.entry))
        }

        AsyncFunction("setNewAlarmTemplate") { (config: AlarmConfigRecord) in
            await AlarmEngine.shared.setTemplate(config.plan)
        }

        AsyncFunction("getOutsideChanges") { () -> [[String: Any]] in
            await AlarmEngine.shared.outsideChanges.map { id, change, entry in
                (entry?.dictionary ?? [:]).merging(
                    ["id": id, "kind": change.kind.rawValue, "revision": change.revision]
                ) { _, new in new }
            }
        }

        AsyncFunction("outsideChangesSaved") { (revisions: [String: Int]) in
            await AlarmEngine.shared.outsideSaved(revisions)
        }

        AsyncFunction("getSnoozes") { () -> [[String: Any]] in
            await AlarmEngine.shared.snoozes.map { snooze in
                ["alarmId": snooze.alarmId, "until": snooze.until.timeIntervalSince1970 * 1000]
            }
        }

        AsyncFunction("dismissEarly") { (id: String) in
            try await AlarmEngine.shared.dismissEarly(id)
        }

        AsyncFunction("setStreak") { (streak: StreakRecord) in
            await AlarmEngine.shared.setStreak(streak.streak)
        }

        AsyncFunction("startTestAlarm") { (config: AlarmConfigRecord) in
            try await AlarmEngine.shared.startTest(config.plan)
        }

        AsyncFunction("stopTestAlarm") { () in
            await AlarmEngine.shared.stopTest()
        }

        Function("getSoundUri") { (soundId: String) -> String? in
            Bundle.main.url(forResource: soundId, withExtension: "wav")?.absoluteString
        }

        AsyncFunction("getSession") { () -> [String: Any]? in
            await AlarmEngine.shared.session?.dictionary
        }

        AsyncFunction("snoozeAlarm") { (id: String) in
            try await AlarmEngine.shared.snooze(id)
        }

        AsyncFunction("stopAlarm") { (id: String) in
            try await AlarmEngine.shared.stop(id)
        }

        AsyncFunction("finishChallenge") { (id: String, number: Int, details: String?) in
            try await AlarmEngine.shared.finishChallenge(id, number: number, details: details)
        }

        AsyncFunction("confirmAwake") { (id: String) in
            try await AlarmEngine.shared.confirmAwake(id)
        }

        AsyncFunction("setChallengeSound") { (id: String, isOn: Bool) in
            try await AlarmEngine.shared.setChallengeSound(id, isOn: isOn)
        }

        AsyncFunction("extendChallengeDeadline") { (id: String) in
            try await AlarmEngine.shared.extendChallenge(id)
        }

        AsyncFunction("getWakeLog") { () -> [[String: Any]] in
            await AlarmEngine.shared.log.map(\.dictionary)
        }

        AsyncFunction("removeFromWakeLog") { (ids: [String]) in
            await AlarmEngine.shared.removeFromLog(Set(ids))
        }

        AsyncFunction("getMotionStatus") { () -> String in
            MotionReader.authorization
        }

        AsyncFunction("requestMotion") { () -> String in
            await MotionReader.requestAuthorization()
        }

        AsyncFunction("readMotion") { (rangAt: Double, upAt: Double) -> [String: Any] in
            try await MotionReader.read(
                rangAt: Date(timeIntervalSince1970: rangAt / 1000),
                upAt: Date(timeIntervalSince1970: upAt / 1000)
            ).dictionary
        }
    }
}

extension AlarmSession {
    var dictionary: [String: Any] {
        [
            "alarmId": alarmId,
            "phase": phase.rawValue,
            "snoozesLeft": snoozesLeft,
            "challengesDone": challengesDone,
            "deadline": deadline.map { $0.timeIntervalSince1970 * 1000 } as Any,
            "soundIsQuiet": soundIsQuiet,
            "soundInChallenge": soundInChallenge,
            "asksForChallenge": asksForChallenge,
        ]
    }
}

extension BookEntry {
    var dictionary: [String: Any] {
        [
            "hour": plan.hour,
            "minute": plan.minute,
            "repeatDays": plan.repeatDays,
            "name": plan.label,
            "maxSnoozes": plan.maxSnoozes,
            "enabled": isOn,
        ]
    }
}

extension WakeEvent {
    var dictionary: [String: Any] {
        [
            "id": id.uuidString,
            "morning": morning.uuidString,
            "alarmId": alarmId,
            "label": label,
            "kind": kind.rawValue,
            "at": at.timeIntervalSince1970 * 1000,
            "utcOffsetMinutes": utcOffsetMinutes,
            "number": number as Any,
            "details": details as Any,
        ]
    }
}

extension MotionResult {
    var dictionary: [String: Any] {
        [
            "firstStepsAt": firstStepsAt.map { $0.timeIntervalSince1970 * 1000 } as Any,
            "wentBackAt": wentBackAt.map { $0.timeIntervalSince1970 * 1000 } as Any,
        ]
    }
}

extension AlarmManager.AuthorizationState {
    var name: String {
        switch self {
        case .authorized: "authorized"
        case .denied: "denied"
        case .notDetermined: "notDetermined"
        @unknown default: "notDetermined"
        }
    }
}

extension UNAuthorizationStatus {
    var name: String {
        switch self {
        case .authorized: "authorized"
        case .notDetermined: "notDetermined"
        default: "denied"
        }
    }
}
