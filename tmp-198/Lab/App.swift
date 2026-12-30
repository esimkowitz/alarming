import ActivityKit
import AlarmKit
import SwiftUI

/// -lab ask|settings|raw|timer|engine|enginetest|clean|open, -seconds <n>, -name <scenario>
@main
struct LabApp: App {
    @State private var status = "working"
    var body: some Scene {
        WindowGroup {
            Text(status).accessibilityIdentifier("status").task {
                do { status = try await run() } catch { status = "failed \(error)" }
                say("status \(status)")
            }
        }
    }

    private func say(_ text: String) { NSLog("[LAB198] %@", text) }

    private func plan(at date: Date) -> AlarmPlan {
        let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
        return AlarmPlan(
            id: "lab", label: "Lab alarm", hour: parts.hour!, minute: parts.minute!, repeatDays: [], sound: "argon.wav",
            snoozeMinutes: 1, maxSnoozes: 3, challengeCount: 0)
    }

    private func run() async throws -> String {
        let defaults = UserDefaults.standard
        let manager = AlarmManager.shared
        let mode = defaults.string(forKey: "lab") ?? "open"
        say("begin \(defaults.string(forKey: "name") ?? "") mode \(mode)")
        let engine = AlarmEngine.shared
        watch()
        switch mode {
        case "ask":
            return "done \(try await engine.requestAuthorization())"
        case "settings":
            await UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!)
            return "done"
        case "clean":
            try await engine.remove("lab")
            engine.stopTest()
            for alarm in try manager.alarms { try? manager.stop(id: alarm.id); try? manager.cancel(id: alarm.id) }
            return "done"
        case "raw", "timer":
            let seconds = defaults.double(forKey: "seconds")
            let attributes = AlarmAttributes<AlarmDetails>(
                presentation: AlarmPresentation(
                    alert: .init(title: "Raw alarm"), countdown: mode == "timer" ? .init(title: "Raw countdown") : nil),
                metadata: AlarmDetails(alarmId: "raw", canDismiss: false), tintColor: .red)
            let configuration: AlarmManager.AlarmConfiguration<AlarmDetails> =
                mode == "raw"
                ? .alarm(schedule: .fixed(.now + seconds), attributes: attributes, sound: .named("argon.wav"))
                : .timer(duration: seconds, attributes: attributes, sound: .named("argon.wav"))
            _ = try await manager.schedule(id: UUID(), configuration: configuration)
            return "done \(Date.now.timeIntervalSince1970 + seconds)"
        case "engine":
            // The next whole minute that is at least 12 seconds away
            let due = Date(timeIntervalSince1970: ((Date.now.timeIntervalSince1970 + 12) / 60).rounded(.up) * 60)
            try await engine.save(BookEntry(plan: plan(at: due), title: "Lab alarm", isOn: true))
            return "done \(due.timeIntervalSince1970)"
        case "enginetest":
            try await engine.startTest(plan(at: .now))
            return "done \(Date.now.timeIntervalSince1970 + 1)"
        default:
            return "done"
        }
    }

    /// Reports what AlarmKit and ActivityKit tell the app, for as long as iOS lets it run.
    private func watch() {
        var task = UIBackgroundTaskIdentifier.invalid
        task = UIApplication.shared.beginBackgroundTask { UIApplication.shared.endBackgroundTask(task) }
        Task {
            for await alarms in AlarmManager.shared.alarmUpdates {
                say("alarms \(alarms.map { "\($0.id.uuidString.prefix(8)) \($0.state)" })")
            }
        }
        Task {
            for await activity in Activity<AlarmAttributes<AlarmDetails>>.activityUpdates {
                say("activity \(activity.id) \(activity.activityState) \(activity.content.state.mode)")
            }
        }
    }
}
