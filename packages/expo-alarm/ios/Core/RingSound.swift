import Foundation

/// A sound at a chosen level. AlarmKit has no volume or fade-in, so these are
/// made by writing a changed copy of the sound: see `SoundLibrary`.
struct RingSound: Hashable, Sendable {
    /// iOS stops the sound of an unanswered alarm after this many seconds.
    static let longestRing: TimeInterval = 15 * 60
    /// An alarm must always be audible.
    static let quietest = 20

    /// File name of the bundled sound.
    var source: String
    /// Percent of the original.
    var volume: Int
    /// How long it takes to reach `volume`. 0 starts there.
    var fadeInSeconds: Int

    /// Whether the bundled file can be used as it is.
    var isOriginal: Bool { volume == 100 && fadeInSeconds == 0 }

    /// Different settings never share a name, so a file that a scheduled alarm
    /// uses is never overwritten.
    var fileName: String {
        if isOriginal { return source }
        let name = "\(Self.prefix)\(URL(fileURLWithPath: source).deletingPathExtension().lastPathComponent)-\(volume)"
        return fadeInSeconds == 0 ? "\(name).wav" : "\(name)-fade\(fadeInSeconds).m4a"
    }

    static let prefix = "ring-"

    /// How much to scale the original at a moment. Squared because hearing is
    /// not linear: halving the samples barely sounds quieter.
    func gain(at seconds: TimeInterval) -> Float {
        let progress = fadeInSeconds == 0 ? 1 : min(1, max(0, seconds / Double(fadeInSeconds)))
        let level = Double(volume) / 100 * (0.1 + 0.9 * progress)
        return Float(level * level)
    }
}

extension AlarmPlan {
    /// For the alarm itself and after a snooze.
    var firstSound: RingSound {
        RingSound(
            source: sound, volume: min(100, max(RingSound.quietest, volume)), fadeInSeconds: max(0, fadeInSeconds))
    }

    /// Without a fade, for when a challenge was ignored.
    var steadySound: RingSound {
        var sound = firstSound
        sound.fadeInSeconds = 0
        return sound
    }
}
