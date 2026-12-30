import AVFAudio
import UIKit

/// Keeps the alarm sounding while its challenge is open. AlarmKit falls silent
/// when Stop is pressed, so from then on the app has to play the sound itself.
///
/// Also plays while an alarm rings with the app on screen, as iOS may keep that one silent: see `Backup`.
/// If it does sound, iOS does not let the app play, or interrupts it.
///
/// Only plays while the app is on screen. Its level follows the phone's media
/// volume, which `MediaVolume` turns up meanwhile.
@MainActor
final class ChallengeSound {
    /// Called when `isQuiet` may have changed.
    var onVolumeChange: (() -> Void)?

    private let audio = AVAudioSession.sharedInstance()
    private let volume = MediaVolume()
    private var url: URL?
    private var player: AVAudioPlayer?
    private var starting: Task<Void, Never>?
    private var volumeObservation: NSKeyValueObservation?

    init() {
        // The app may have been quit while it was up
        volume.restore()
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
    ///
    /// - Parameter delay: Gives an alarm that just went off the time to sound by itself.
    func play(_ url: URL?, after delay: TimeInterval = 0) {
        if url != self.url {
            stop()
            self.url = url
        } else if delay > 0 {
            return
        }
        // The same sound also starts again: a ring that was stopped may have interrupted it
        resume(after: delay)
    }

    /// Starts again after something else, such as a phone call, took over.
    func resume(after delay: TimeInterval = 0) {
        guard let url, player?.isPlaying != true else { return }
        starting?.cancel()
        starting = Task {
            if delay > 0 { try? await Task.sleep(for: .seconds(delay)) }
            if Task.isCancelled { return }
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
        volume.raise()
        volumeObservation = audio.observe(\.outputVolume) { [weak self] _, _ in
            Task { @MainActor in self?.onVolumeChange?() }
        }
        return true
    }

    private func stop() {
        starting?.cancel()
        volumeObservation = nil
        volume.restore()
        guard let player else { return }
        player.stop()
        self.player = nil
        try? audio.setActive(false, options: .notifyOthersOnDeactivation)
    }
}
