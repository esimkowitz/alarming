import ActivityKit
import AlarmKit
import SwiftUI
import UIKit

/// Clears the empty Live Activity that iOS leaves in the Dynamic Island after a ringing alarm is swiped
/// away: https://developer.apple.com/forums/thread/819556. The app can neither see nor end it.
///
/// iOS treats it as an alarm that still rings, so only another alarm takes its place. Ours is silent and is
/// stopped at once, before anyone sees it. That can leave one behind too, but that one gives way to a Live
/// Activity with a higher score, which can be ended as usual. It is started first and waits in line, because
/// that needs the app on screen. The rest goes on if the app is left, which most people do within seconds.
///
/// Our alarm only takes the place of the empty one if that is alone. So ours must not start before iOS has left
/// it there, and no countdown may have a Live Activity meanwhile (`isClearing`). Ours shows the same.
///
/// AlarmKit has no setting to turn off vibration.
@MainActor
final class StuckActivity {
    /// What an alarm counts down to, and the title it has there.
    struct Countdown {
        var title: LocalizedStringResource
        var date: Date
    }

    private typealias LiveActivity = Activity<AlarmAttributes<AlarmDetails>>
    private enum Failure: Error { case neverRang }

    /// Our silent alarm, while there is one.
    private(set) var alarmID: UUID?

    private let manager = AlarmManager.shared
    private let sounds: SoundLibrary
    private var hasRung = false
    /// Waits in line for the place of the empty one.
    private var activity: LiveActivity?
    private var work: Task<Void, Never>?
    /// While true, an alarm must be set for a time, not as a countdown.
    private(set) var isClearing = false

    init(sounds: SoundLibrary) {
        self.sounds = sounds
        // Ours is still there if the app was quit before it could end it
        Task {
            for activity in LiveActivity.activities where activity.attributes.metadata?.alarmId == Self.noAlarm {
                if activity.id != self.activity?.id { await activity.end(nil, dismissalPolicy: .immediate) }
            }
        }
    }

    /// Call it with the app on screen.
    ///
    /// - Parameter date: When to begin. iOS leaves it more than a second after the alarm has ended.
    /// - Parameter countdown: What to show meanwhile. Nil shows nothing.
    /// - Parameter isAllowed: Asked right before anything is set, as an alarm may have come in between.
    /// - Parameter resetCountdowns: Sets every countdown again, as `isClearing` has changed.
    /// - Parameter onRing: Our alarm has rung, and may have vibrated.
    /// - Parameter onDone: The Dynamic Island is clear.
    func clear(
        from date: Date, showing countdown: @escaping () -> Countdown?, ifAllowed isAllowed: @escaping () -> Bool,
        resetCountdowns: @escaping () async -> Void, onRing: @escaping () -> Void, onDone: @escaping () -> Void
    ) {
        guard work == nil else { return }
        work = Task {
            let assertion = UIApplication.shared.beginBackgroundTask { [weak self] in
                MainActor.assumeIsolated { self?.giveUp() }
            }
            do {
                // Without a file that is there, iOS would play its own sound
                let sound = try sounds.silence()
                isClearing = true
                await resetCountdowns()
                // iOS needs a second to take away a countdown
                try await Task.sleep(for: .seconds(max(countdown() == nil ? 0 : 1, date.timeIntervalSinceNow)))
                if isAllowed() {
                    activity = try waitInLine(showing: countdown())
                    try await ringAndStop(sound: sound)
                    onRing()
                    // iOS may need more than a second to put back what we left, and to give way
                    try await Task.sleep(for: .seconds(2.5))
                    onDone()
                }
            } catch {
                NSLog("[ExpoAlarm] Could not clear the Dynamic Island: %@", String(describing: error))
            }
            isClearing = false
            await resetCountdowns()
            await activity?.end(nil, dismissalPolicy: .immediate)
            activity = nil
            work = nil
            UIApplication.shared.endBackgroundTask(assertion)
        }
    }

    /// The countdown has changed, such as when the app is left.
    func show(_ countdown: Countdown?) {
        guard let activity else { return }
        let content = Self.content(countdown)
        guard content.state.mode != activity.content.state.mode else { return }
        Task { await activity.update(content) }
    }

    /// Stops our alarm the moment it rings.
    func alarmsChanged(_ alarms: [Alarm]) {
        guard let alarmID, alarms.contains(where: { $0.id == alarmID && $0.state == .alerting }) else { return }
        do {
            try manager.stop(id: alarmID)
            hasRung = true
        } catch {
            NSLog("[ExpoAlarm] Could not stop the silent alarm: %@", String(describing: error))
        }
    }

    /// The app may not be there any more to stop our alarm.
    private func giveUp() {
        work?.cancel()
        if let alarmID { end(alarmID) }
    }

    private func ringAndStop(sound: String) async throws {
        let id = UUID()
        alarmID = id
        hasRung = false
        defer {
            if !hasRung { end(id) }
            alarmID = nil
        }
        // iOS may ignore an alarm that is set for too soon
        _ = try await manager.schedule(
            id: id,
            configuration: AlarmManager.AlarmConfiguration<AlarmDetails>.alarm(
                schedule: .fixed(.now + 1), attributes: Self.attributes, sound: .named(sound)))
        // `alarmsChanged` is told first. Asking as well makes sure that it never goes on ringing.
        for _ in 0..<60 {
            try await Task.sleep(for: .milliseconds(100))
            if !hasRung { alarmsChanged((try? manager.alarms) ?? []) }
            if hasRung { return }
        }
        throw Failure.neverRang
    }

    private func waitInLine(showing countdown: Countdown?) throws -> LiveActivity {
        var attributes = Self.attributes
        attributes.presentation.countdown = countdown.map { .init(title: $0.title) }
        return try Activity.request(attributes: attributes, content: Self.content(countdown))
    }

    /// Has the highest score there is. The widget extension draws nothing for one that is paused.
    private static func content(_ countdown: Countdown?) -> ActivityContent<AlarmPresentationState> {
        let mode: AlarmPresentationState.Mode =
            if let countdown {
                // Always the same for the same date, so that nothing is updated for no reason
                .countdown(
                    .init(
                        totalCountdownDuration: 60, previouslyElapsedDuration: 0, startDate: countdown.date - 60,
                        fireDate: countdown.date))
            } else {
                .paused(.init(totalCountdownDuration: 1, previouslyElapsedDuration: 0))
            }
        return ActivityContent(
            state: AlarmPresentationState(alarmID: UUID(), mode: mode), staleDate: nil, relevanceScore: .infinity)
    }

    private func end(_ id: UUID) {
        // Each throws when it does not apply, which is fine
        try? manager.stop(id: id)
        try? manager.cancel(id: id)
    }

    private static let noAlarm = ""

    /// The title is seen only if something goes wrong.
    private static var attributes: AlarmAttributes<AlarmDetails> {
        AlarmAttributes(
            presentation: AlarmPresentation(alert: .init(title: "Alarm off")),
            metadata: AlarmDetails(alarmId: noAlarm, canDismiss: false), tintColor: AlarmEngine.red)
    }
}
