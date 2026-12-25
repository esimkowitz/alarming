import AlarmKit
import ExpoModulesCore

/// Connects JavaScript to `AlarmEngine`, which does all the work.
public class ExpoAlarmModule: Module {
    public func definition() -> ModuleDefinition {
        Name("ExpoAlarm")

        Events("onSessionChange", "onAlarmSwitch")

        OnCreate { [weak self] in
            Task { @MainActor in
                AlarmEngine.shared.onSessionChange = { [weak self] session in
                    self?.sendEvent("onSessionChange", ["session": session?.dictionary as Any])
                }
                AlarmEngine.shared.onSwitch = { [weak self] in self?.sendEvent("onAlarmSwitch", [:]) }
            }
        }

        AsyncFunction("getAuthorizationStatus") { () -> String in
            await AlarmEngine.shared.authorization.name
        }

        AsyncFunction("requestAuthorization") { () -> String in
            try await AlarmEngine.shared.requestAuthorization().name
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

        AsyncFunction("getSwitches") { () -> [String: Bool] in
            await AlarmEngine.shared.switches
        }

        AsyncFunction("switchesSaved") { (switches: [String: Bool]) in
            await AlarmEngine.shared.switchesSaved(switches)
        }

        AsyncFunction("setNewAlarmTemplate") { (config: AlarmConfigRecord) in
            await AlarmEngine.shared.setTemplate(config.plan)
        }

        AsyncFunction("getCreatedAlarms") { () -> [[String: Any]] in
            await AlarmEngine.shared.created.map(\.createdDictionary)
        }

        AsyncFunction("createdAlarmsSaved") { (ids: [String]) in
            await AlarmEngine.shared.createdSaved(ids)
        }

        AsyncFunction("getOutsideChanges") { () -> [String: Any] in
            let changes = await AlarmEngine.shared.outsideChanges
            return [
                "edited": changes.edited.map { edit in
                    edit.entry.createdDictionary.merging(["revision": edit.revision]) { _, new in new }
                },
                "deleted": changes.deleted,
            ]
        }

        AsyncFunction("outsideChangesSaved") { (edited: [String: Int], deleted: [String]) in
            await AlarmEngine.shared.changesSaved(edited: edited, deleted: deleted)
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
        ]
    }
}

extension BookEntry {
    var createdDictionary: [String: Any] {
        [
            "id": plan.id,
            "hour": plan.hour,
            "minute": plan.minute,
            "repeatDays": plan.repeatDays,
            "name": (plan.label == AlarmPlan.unnamed ? nil : plan.label) as Any,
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
