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
/// AlarmKit has no setting to turn off vibration.
@MainActor
final class StuckActivity {
    private enum Failure: Error { case neverRang }

    /// Our silent alarm, while there is one.
    private(set) var alarmID: UUID?

    private let manager = AlarmManager.shared
    private let sounds: SoundLibrary
    private var hasRung = false
    private var work: Task<Void, Never>?

    init(sounds: SoundLibrary) {
        self.sounds = sounds
        // Ours is still there if the app was quit before it could end it
        Task {
            for activity in Activity<AlarmAttributes<AlarmDetails>>.activities {
                guard case .paused = activity.content.state.mode else { continue }
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
    }

    /// - Parameter date: When to begin. iOS leaves it more than a second after the swipe.
    /// - Parameter isAllowed: Asked right before anything is set, as an alarm may have come in between.
    /// - Parameter onRing: Our alarm has rung, and may have vibrated.
    /// - Parameter onDone: The Dynamic Island is clear.
    func clear(
        from date: Date, ifAllowed isAllowed: @escaping () -> Bool, onRing: @escaping () -> Void,
        onDone: @escaping () -> Void
    ) {
        guard work == nil else { return }
        work = Task {
            let assertion = UIApplication.shared.beginBackgroundTask { [weak self] in
                MainActor.assumeIsolated { self?.giveUp() }
            }
            defer {
                work = nil
                UIApplication.shared.endBackgroundTask(assertion)
            }
            do {
                try await Task.sleep(for: .seconds(max(0, date.timeIntervalSinceNow)))
                guard isAllowed() else { return }
                // Without a file that is there, iOS would play its own sound
                let sound = try sounds.silence()
                let activity = try waitInLine()
                do {
                    try await ringAndStop(sound: sound)
                    onRing()
                    // iOS may need more than a second to put back what we left, and to give way
                    try await Task.sleep(for: .seconds(2.5))
                    onDone()
                } catch {
                    await activity.end(nil, dismissalPolicy: .immediate)
                    throw error
                }
                await activity.end(nil, dismissalPolicy: .immediate)
            } catch {
                NSLog("[ExpoAlarm] Could not clear the Dynamic Island: %@", String(describing: error))
            }
        }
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

    /// Has the highest score there is. The widget extension draws nothing for one that is paused.
    private func waitInLine() throws -> Activity<AlarmAttributes<AlarmDetails>> {
        let state = AlarmPresentationState(
            alarmID: UUID(), mode: .paused(.init(totalCountdownDuration: 1, previouslyElapsedDuration: 0)))
        return try Activity.request(
            attributes: Self.attributes,
            content: .init(state: state, staleDate: nil, relevanceScore: .infinity))
    }

    private func end(_ id: UUID) {
        // Each throws when it does not apply, which is fine
        try? manager.stop(id: id)
        try? manager.cancel(id: id)
    }

    /// Seen only if something goes wrong.
    private static var attributes: AlarmAttributes<AlarmDetails> {
        AlarmAttributes(
            presentation: AlarmPresentation(alert: .init(title: "Alarm off")),
            metadata: AlarmDetails(alarmId: "", canDismiss: false), tintColor: AlarmEngine.red)
    }
}
