import AVFAudio
import ActivityKit
import AlarmKit
import AppIntents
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
            for activity in Activity<AlarmAttributes<AlarmDetails>>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            for alarm in try manager.alarms { try? manager.stop(id: alarm.id); try? manager.cancel(id: alarm.id) }
            return "done"
        case "spec":
            return try await spec(defaults)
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

    // MARK: - Theories, described by launch arguments. loop.py has the list.

    private struct OtherDetails: AlarmMetadata {}

    private func spec(_ defaults: UserDefaults) async throws -> String {
        func text(_ key: String, _ fallback: String) -> String { defaults.string(forKey: key) ?? fallback }
        let seconds = Double(text("seconds", "12"))!
        var due = Date.now + seconds
        if text("when", "fixed") == "relative" {
            due = Date(timeIntervalSince1970: ((Date.now.timeIntervalSince1970 + seconds) / 60).rounded(.up) * 60)
        }

        // A Live Activity that starts by itself: <style>@<seconds before the alarm>, such as transient@10
        let scheduled = text("starts", "").split(separator: "@")
        if scheduled.count == 2 {
            let start = due - Double(scheduled[1])!
            let sound: AlertConfiguration.AlertSound = .named("argon.wav")
            _ = try Activity.request(
                attributes: ownAttributes, content: ownContent(until: due, text("own", "countdown")),
                pushType: nil, style: scheduled[0] == "transient" ? .transient : .standard,
                alertConfiguration: AlertConfiguration(title: "Alarm", body: "Soon", sound: sound), start: start)
        }
        // One that is there now
        if text("hold", "") == "now" {
            _ = try Activity.request(
                attributes: ownAttributes, content: ownContent(until: .now + 3600, text("own", "countdown")))
        }

        for index in 0..<Int(text("count", "1"))! {
            let at = due + Double(index) * Double(text("gap", "0"))!
            switch text("meta", "drawn") {
            case "other": try await setAlarm(at: at, OtherDetails(), defaults)
            case "none": try await setAlarm(at: at, OtherDetails?.none, defaults)
            default: try await setAlarm(at: at, AlarmDetails(alarmId: "raw", canDismiss: false), defaults)
            }
        }
        return "done \(due.timeIntervalSince1970)"
    }

    private var ownAttributes: AlarmAttributes<AlarmDetails> {
        AlarmAttributes(
            presentation: AlarmPresentation(alert: .init(title: "Own"), countdown: .init(title: "Own countdown")),
            metadata: AlarmDetails(alarmId: "own", canDismiss: false), tintColor: .red)
    }

    /// The widget extension draws nothing for one that is paused.
    private func ownContent(until date: Date, _ kind: String) -> ActivityContent<AlarmPresentationState> {
        let mode: AlarmPresentationState.Mode =
            kind == "unseen"
            ? .paused(.init(totalCountdownDuration: 1, previouslyElapsedDuration: 0))
            : .countdown(
                .init(totalCountdownDuration: 60, previouslyElapsedDuration: 0, startDate: date - 60, fireDate: date))
        return .init(
            state: AlarmPresentationState(alarmID: UUID(), mode: mode), staleDate: nil,
            relevanceScore: UserDefaults.standard.double(forKey: "score"))
    }

    private func setAlarm<M: AlarmMetadata>(at date: Date, _ metadata: M?, _ defaults: UserDefaults) async throws {
        func text(_ key: String, _ fallback: String) -> String { defaults.string(forKey: key) ?? fallback }
        let button = AlarmButton(text: "Again", textColor: .white, systemImageName: "repeat")
        let second = text("second", "none")
        let behavior: AlarmPresentation.Alert.SecondaryButtonBehavior? =
            switch second {
            case "countdown": .countdown
            case "custom": .custom
            default: nil
            }
        let intent: (any LiveActivityIntent)? =
            if second == "custom" { SnoozeAlarmIntent(alarmId: "raw", ring: .main) } else { nil }
        let alert = AlarmPresentation.Alert(
            title: "Raw alarm", secondaryButton: behavior == nil ? nil : button, secondaryButtonBehavior: behavior)
        let when = text("when", "fixed")
        let counts = when == "timer" || when == "pre" || second == "countdown" || text("present", "") == "all"
        let attributes = AlarmAttributes<M>(
            presentation: AlarmPresentation(
                alert: alert, countdown: counts ? .init(title: "Raw countdown") : nil,
                paused: text("present", "") == "all" ? .init(title: "Raw paused", resumeButton: button) : nil),
            metadata: metadata, tintColor: .red)
        let left = max(1, date.timeIntervalSinceNow)
        let lead = min(left - 1, Double(text("lead", "8"))!)
        let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
        let schedule: Alarm.Schedule? =
            switch when {
            case "timer": nil
            case "pre": .fixed(date - lead)
            case "relative":
                .relative(.init(time: .init(hour: parts.hour!, minute: parts.minute!), repeats: .never))
            default: .fixed(date)
            }
        let before: TimeInterval? = when == "timer" ? left : when == "pre" ? lead : nil
        let after: TimeInterval? = second == "countdown" ? 60 : nil
        _ = try await AlarmManager.shared.schedule(
            id: UUID(),
            configuration: AlarmManager.AlarmConfiguration<M>(
                countdownDuration: before == nil && after == nil ? nil : .init(preAlert: before, postAlert: after),
                schedule: schedule, attributes: attributes, stopIntent: nil,
                secondaryIntent: intent,
                sound: text("sound", "named") == "named" ? .named("argon.wav") : .default))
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
