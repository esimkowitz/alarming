import AVFAudio
import MediaPlayer
import UIKit

/// Turns the media volume all the way up while the app plays an alarm, and back down after it. How loud
/// the alarm should be is in its sound already: see `SoundLibrary`.
///
/// iOS has no API for this. The slider in Apple's own volume view does change it, so this moves that one,
/// out of sight. If an iOS update breaks it, the sound plays at the media volume, as it would without.
///
/// It must never stay up. So it goes down as soon as the app is being left, while the slider still works,
/// and what it was is only forgotten once it is back.
@MainActor
final class MediaVolume {
    private static let key = "mediaVolumeBefore"
    private static let top: Float = 1

    private let audio = AVAudioSession.sharedInstance()
    private let view = MPVolumeView(frame: CGRect(x: -2000, y: -2000, width: 100, height: 40))
    /// The app is playing an alarm.
    private var isWanted = false
    /// Whether this has turned it up, and not back down yet.
    private var isUp = false
    /// The user turned it down during this alarm.
    private var isDeclined = false
    private var work: Task<Void, Never>?

    /// What it was. Saved, in case the app is quit while it is up.
    private var before: Float? {
        get { UserDefaults.standard.object(forKey: Self.key) as? Float }
        set { UserDefaults.standard.set(newValue, forKey: Self.key) }
    }

    init() {
        isUp = before != nil
        observe(UIApplication.willResignActiveNotification) { $0.lower() }
        observe(UIApplication.didBecomeActiveNotification) { $0.isWanted ? $0.lift() : $0.lower() }
    }

    /// Call it once the sound plays. Safe to call repeatedly.
    func raise() {
        guard !isWanted else { return }
        isWanted = true
        isDeclined = false
        lift()
    }

    /// The sound has stopped. Leaves the volume as it is if this never turned it up.
    func restore() {
        isWanted = false
        lower()
    }

    private func lift() {
        guard !isUp, !isDeclined, playsAloud, audio.outputVolume < Self.top,
            UIApplication.shared.applicationState == .active
        else { return }
        before = audio.outputVolume
        isUp = true
        work?.cancel()
        work = Task { _ = await move(to: Self.top) }
    }

    private func lower() {
        guard isUp, let before else { return }
        let isMoving = work != nil
        work?.cancel()
        // Anything else was chosen by the user meanwhile
        if !isMoving, audio.outputVolume < Self.top {
            isDeclined = isWanted
            forget()
            return
        }
        work = Task {
            guard await move(to: before) else { return }
            forget()
            // The app was only left for a moment
            if isWanted { lift() }
        }
    }

    private func forget() {
        before = nil
        isUp = false
    }

    /// Full volume could hurt someone who wears headphones.
    private var playsAloud: Bool {
        audio.currentRoute.outputs.allSatisfy { $0.portType == .builtInSpeaker }
    }

    /// - Returns: Whether it is there now.
    private func move(to volume: Float) async -> Bool {
        defer { if !Task.isCancelled { work = nil } }
        // The slider works only in a window, and a moment after it got there
        if view.window == nil {
            view.accessibilityElementsHidden = true
            window?.addSubview(view)
            try? await Task.sleep(for: .milliseconds(150))
        }
        guard !Task.isCancelled else { return false }
        guard let slider = view.subviews.lazy.compactMap({ $0 as? UISlider }).first else {
            NSLog("[ExpoAlarm] Could not change the media volume")
            return false
        }
        slider.value = volume
        slider.sendActions(for: .valueChanged)
        try? await Task.sleep(for: .milliseconds(300))
        // iOS rounds it to one of its 16 steps
        return !Task.isCancelled && abs(audio.outputVolume - volume) < 0.07
    }

    private var window: UIWindow? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.lazy.compactMap { $0.keyWindow ?? $0.windows.first }.first
    }

    private func observe(_ name: Notification.Name, _ act: @escaping @MainActor (MediaVolume) -> Void) {
        NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                act(self)
            }
        }
    }
}
