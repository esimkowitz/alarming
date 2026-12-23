import AVFAudio
import UIKit

/// Keeps the alarm sounding while its challenge is open. AlarmKit falls silent
/// when Stop is pressed, so from then on the app has to play the sound itself.
///
/// Only plays while the app is on screen. Its level follows the phone's media
/// volume, which an app cannot raise.
@MainActor
final class ChallengeSound {
    /// Called when `isQuiet` may have changed.
    var onVolumeChange: (() -> Void)?

    private let audio = AVAudioSession.sharedInstance()
    private var url: URL?
    private var player: AVAudioPlayer?
    private var starting: Task<Void, Never>?
    private var volumeObservation: NSKeyValueObservation?

    init() {
        NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification, object: nil, queue: .main
        ) { [weak self] notification in
            let type = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard type == AVAudioSession.InterruptionType.ended.rawValue else { return }
            MainActor.assumeIsolated { self?.resume() }
        }
    }

    /// Whether the media volume is too low for the sound to be much use.
    var isQuiet: Bool { player != nil && audio.outputVolume < 0.3 }

    /// Plays a sound until told otherwise. Nil stops. Safe to call repeatedly.
    func play(_ url: URL?) {
        guard url != self.url else { return }
        stop()
        self.url = url
        resume()
    }

    /// Starts again after something else, such as a phone call, took over.
    func resume() {
        guard let url, player?.isPlaying != true else { return }
        starting?.cancel()
        starting = Task {
            // iOS can refuse for a moment while its own alarm sound ends
            for _ in 0..<20 {
                if start(url) { break }
                try? await Task.sleep(for: .milliseconds(250))
                if Task.isCancelled { return }
            }
            onVolumeChange?()
        }
    }

    private func start(_ url: URL) -> Bool {
        do {
            // Playback also ignores the silent switch
            try audio.setCategory(.playback)
            try audio.setActive(true)
            let player = try self.player ?? AVAudioPlayer(contentsOf: url)
            player.numberOfLoops = -1
            self.player = player
            guard player.play() else { return false }
        } catch {
            return false
        }
        volumeObservation = audio.observe(\.outputVolume) { [weak self] _, _ in
            Task { @MainActor in self?.onVolumeChange?() }
        }
        return true
    }

    private func stop() {
        starting?.cancel()
        volumeObservation = nil
        guard let player else { return }
        player.stop()
        self.player = nil
        try? audio.setActive(false, options: .notifyOthersOnDeactivation)
    }
}
