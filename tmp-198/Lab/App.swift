import AVFAudio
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
            for activity in Activity<AlarmAttributes<AlarmDetails>>.activities where activity.attributes.metadata?.alarmId == "hold" {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            for alarm in try manager.alarms { try? manager.stop(id: alarm.id); try? manager.cancel(id: alarm.id) }
            return "done"
        case "burst":
            let seconds = defaults.double(forKey: "seconds")
            for time in [0, 0, 1, 2] {
                let attributes = AlarmAttributes<AlarmDetails>(
                    presentation: AlarmPresentation(alert: .init(title: "Raw alarm")),
                    metadata: AlarmDetails(alarmId: "raw", canDismiss: false), tintColor: .red)
                _ = try await manager.schedule(
                    id: UUID(),
                    configuration: .alarm(schedule: .fixed(.now + seconds + Double(time)), attributes: attributes))
            }
            return "done \(Date.now.timeIntervalSince1970 + seconds)"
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
        case "post", "all", "pre", "default", "audio":
            let seconds = defaults.double(forKey: "seconds")
            let again = AlarmButton(text: "Again", textColor: .white, systemImageName: "repeat")
            let alert: AlarmPresentation.Alert =
                mode == "post"
                ? .init(title: "Raw alarm", secondaryButton: again, secondaryButtonBehavior: .countdown)
                : .init(title: "Raw alarm")
            let presentation =
                mode == "default" || mode == "audio"
                ? AlarmPresentation(alert: alert)
                : AlarmPresentation(
                    alert: alert, countdown: .init(title: "Raw countdown"),
                    paused: .init(title: "Raw paused", resumeButton: again))
            let attributes = AlarmAttributes<AlarmDetails>(
                presentation: presentation, metadata: AlarmDetails(alarmId: "raw", canDismiss: false), tintColor: .red)
            let duration: Alarm.CountdownDuration? =
                switch mode {
                case "post": .init(preAlert: nil, postAlert: 60)
                case "pre": .init(preAlert: 20, postAlert: nil)
                default: nil
                }
            if mode == "audio" { try playInBackground() }
            _ = try await manager.schedule(
                id: UUID(),
                configuration: AlarmManager.AlarmConfiguration<AlarmDetails>(
                    countdownDuration: duration, schedule: .fixed(.now + seconds), attributes: attributes))
            return "done \(Date.now.timeIntervalSince1970 + seconds)"
        case "hold":
            // A Live Activity of our own, to have a place in the Dynamic Island before others come
            let attributes = AlarmAttributes<AlarmDetails>(
                presentation: AlarmPresentation(alert: .init(title: "Hold"), countdown: .init(title: "Hold")),
                metadata: AlarmDetails(alarmId: "hold", canDismiss: false), tintColor: .red)
            let state = AlarmPresentationState(
                alarmID: UUID(),
                mode: .countdown(
                    .init(
                        totalCountdownDuration: 3600, previouslyElapsedDuration: 0, startDate: .now,
                        fireDate: .now + 3600)))
            _ = try Activity.request(
                attributes: attributes,
                content: .init(state: state, staleDate: nil, relevanceScore: defaults.double(forKey: "score")))
            return "done"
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

    /// What an app can still do if it plays (silent) audio all night, so that iOS never suspends it: notice the
    /// ring, see that the phone is unlocked, and play a sound of its own.
    private func playInBackground() throws {
        try AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
        try AVAudioSession.sharedInstance().setActive(true)
        let player = try AVAudioPlayer(contentsOf: Bundle.main.url(forResource: "argon", withExtension: "wav")!)
        player.volume = 0
        player.numberOfLoops = -1
        player.play()
        Self.player = player
        Task {
            for await alarms in AlarmManager.shared.alarmUpdates where alarms.contains(where: { $0.state == .alerting }) {
                player.volume = 1
                say("OWN SOUND playing \(player.isPlaying) unlocked \(UIApplication.shared.isProtectedDataAvailable) state \(UIApplication.shared.applicationState.rawValue)")
                let attributes = AlarmAttributes<AlarmDetails>(
                    presentation: AlarmPresentation(alert: .init(title: "Own")),
                    metadata: AlarmDetails(alarmId: "hold", canDismiss: false), tintColor: .red)
                do {
                    _ = try Activity.request(
                        attributes: attributes,
                        content: .init(
                            state: AlarmPresentationState(
                                alarmID: UUID(), mode: .paused(.init(totalCountdownDuration: 1, previouslyElapsedDuration: 0))),
                            staleDate: nil, relevanceScore: .infinity))
                    say("OWN ACTIVITY started")
                } catch { say("OWN ACTIVITY refused \(error)") }
            }
        }
    }

    private static var player: AVAudioPlayer?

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
