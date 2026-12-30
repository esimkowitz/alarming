import AVFAudio
import MediaPlayer
import UIKit

/// Turns the media volume all the way up while the app plays an alarm, and back down after it. How loud
/// the alarm should be is in its sound already: see `SoundLibrary`.
///
/// iOS has no API for this. The slider in Apple's own volume view does change it, so this moves that one,
/// out of sight. If an iOS update breaks it, the sound plays at the media volume, as it would without.
@MainActor
final class MediaVolume {
    private static let key = "mediaVolumeBefore"
    private static let raised: Float = 1

    private let audio = AVAudioSession.sharedInstance()
    private let view = MPVolumeView(frame: CGRect(x: -2000, y: -2000, width: 100, height: 40))
    private var work: Task<Void, Never>?

    /// What it was. Saved, in case the app is quit while it is up.
    private var before: Float? {
        get { UserDefaults.standard.object(forKey: Self.key) as? Float }
        set { UserDefaults.standard.set(newValue, forKey: Self.key) }
    }

    /// Call it once the sound plays. Does nothing the second time, so someone who turns it down is left alone.
    func raise() {
        guard before == nil, playsAloud, audio.outputVolume < Self.raised else { return }
        before = audio.outputVolume
        set(Self.raised)
    }

    /// Safe to call at any time.
    func restore() {
        guard let before else { return }
        self.before = nil
        // Anything else was chosen by the user meanwhile
        guard audio.outputVolume >= Self.raised else { return }
        set(before)
    }

    /// Full volume could hurt someone who wears headphones.
    private var playsAloud: Bool {
        audio.currentRoute.outputs.allSatisfy { $0.portType == .builtInSpeaker }
    }

    private func set(_ volume: Float) {
        work?.cancel()
        work = Task {
            // The slider works only in a window, and a moment after it got there
            if view.window == nil {
                view.accessibilityElementsHidden = true
                window?.addSubview(view)
                try? await Task.sleep(for: .milliseconds(150))
                if Task.isCancelled { return }
            }
            guard let slider = view.subviews.lazy.compactMap({ $0 as? UISlider }).first else {
                NSLog("[ExpoAlarm] Could not change the media volume")
                return
            }
            slider.value = volume
            slider.sendActions(for: .valueChanged)
        }
    }

    private var window: UIWindow? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.lazy.compactMap { $0.keyWindow ?? $0.windows.first }.first
    }
}
