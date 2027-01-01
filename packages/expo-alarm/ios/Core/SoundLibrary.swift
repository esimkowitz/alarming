#if canImport(AVFAudio)
import AVFAudio
import Foundation

/// Writes copies of the bundled sounds at other levels, where AlarmKit finds them.
struct SoundLibrary: Sendable {
    enum Failure: Error { case unreadable }

    /// Where the bundled sounds are.
    var originals: URL
    /// Where the copies go.
    var folder: URL

    /// Rings in place of a sound that is not there, such as one an app update removed.
    static let fallback = "argon.wav"

    /// Makes sure a sound is ready to play. Can take a second or two for a fade.
    func prepare(_ sound: RingSound) throws {
        guard !sound.isOriginal, !exists(sound) else { return }

        // Alarms must be able to ring after a restart, before the phone is unlocked
        let unprotected: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.none]
        try add(sound.fileName, attributes: unprotected) { try write(sound, to: $0) }
    }

    /// The name of a sound that cannot be heard. Throws rather than return a file that is not there,
    /// as iOS would then play its own.
    func silence() throws -> String {
        let name = "silence.wav"
        guard !FileManager.default.fileExists(atPath: folder.appending(path: name).path) else { return name }
        try add(name, write: writeSilence)
        return name
    }

    /// The name to give AlarmKit. Falls back to the original, so that a problem
    /// here makes an alarm too loud but never silent. Nil if there is no such sound
    /// and no Argon either.
    func playableName(_ sound: RingSound) -> String? {
        if !sound.isOriginal, exists(sound) { return sound.fileName }
        return original(of: sound)
    }

    func playableURL(_ sound: RingSound) -> URL? {
        playableName(sound).map { name in
            (name.hasPrefix(RingSound.prefix) ? folder : originals).appending(path: name)
        }
    }

    func removeAll(except used: Set<RingSound>) {
        let names = Set(used.map(\.fileName))
        let files = (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? []
        for name in files where name.hasPrefix(RingSound.prefix) && !names.contains(name) {
            try? FileManager.default.removeItem(at: folder.appending(path: name))
        }
    }

    // MARK: - Writing

    /// The bundled file to play or copy for a sound.
    private func original(of sound: RingSound) -> String? {
        [sound.source, Self.fallback].first {
            FileManager.default.fileExists(atPath: originals.appending(path: $0).path)
        }
    }

    /// Only a complete file may get the final name, so it is written somewhere else first.
    ///
    /// - Parameter attributes: For the file, and for the folder if this makes it.
    private func add(
        _ name: String, attributes: [FileAttributeKey: Any]? = nil, write: (URL) throws -> Void
    ) throws {
        let files = FileManager.default
        try files.createDirectory(at: folder, withIntermediateDirectories: true, attributes: attributes)
        let draft = files.temporaryDirectory.appending(path: "\(UUID().uuidString)-\(name)")
        defer { try? files.removeItem(at: draft) }
        try write(draft)
        if let attributes { try files.setAttributes(attributes, ofItemAtPath: draft.path) }
        try files.moveItem(at: draft, to: folder.appending(path: name))
    }

    private func url(_ sound: RingSound) -> URL { folder.appending(path: sound.fileName) }

    private func exists(_ sound: RingSound) -> Bool {
        FileManager.default.fileExists(atPath: url(sound).path)
    }

    private func write(_ sound: RingSound, to url: URL) throws {
        guard let source = original(of: sound) else { throw Failure.unreadable }
        let input = try AVAudioFile(forReading: originals.appending(path: source))
        let format = input.processingFormat
        guard input.length > 0,
            let original = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(input.length)),
            let scaled = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: original.frameCapacity)
        else { throw Failure.unreadable }
        try input.read(into: original)

        var settings: [String: Any] = [
            AVSampleRateKey: format.sampleRate, AVNumberOfChannelsKey: format.channelCount,
        ]
        if sound.fadeInSeconds == 0 {
            // iOS repeats the file, so like the original it must loop without a gap
            settings[AVFormatIDKey] = kAudioFormatLinearPCM
            settings[AVLinearPCMBitDepthKey] = 16
        } else {
            settings[AVFormatIDKey] = kAudioFormatMPEG4AAC
            settings[AVEncoderBitRatePerChannelKey] = 64_000
        }
        let output = try AVAudioFile(forWriting: url, settings: settings)

        scale(original, into: scaled, for: sound, from: 0)
        try output.write(from: scaled)
        guard sound.fadeInSeconds > 0 else { return }

        // Repeating this file would fade in again, so make it outlast the alarm
        let end = AVAudioFramePosition(RingSound.longestRing * format.sampleRate)
        let steady = AVAudioFramePosition(Double(sound.fadeInSeconds) * format.sampleRate)
        var position = AVAudioFramePosition(scaled.frameLength)
        var isSteady = false
        while position < end {
            if !isSteady {
                scale(original, into: scaled, for: sound, from: position)
                isSteady = position >= steady
            }
            try output.write(from: scaled)
            position += AVAudioFramePosition(scaled.frameLength)
        }
    }

    /// One second. The file is only complete once this has returned.
    private func writeSilence(to url: URL) throws {
        let rate = 44_100.0
        guard let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1),
            let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(rate)),
            let samples = buffer.floatChannelData?[0]
        else { throw Failure.unreadable }
        buffer.frameLength = buffer.frameCapacity
        samples.update(repeating: 0, count: Int(buffer.frameLength))
        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1,
            AVLinearPCMBitDepthKey: 16,
        ]
        try AVAudioFile(forWriting: url, settings: settings).write(from: buffer)
    }

    private func scale(
        _ input: AVAudioPCMBuffer, into output: AVAudioPCMBuffer, for sound: RingSound,
        from start: AVAudioFramePosition
    ) {
        output.frameLength = input.frameLength
        guard let source = input.floatChannelData, let target = output.floatChannelData else { return }
        let rate = input.format.sampleRate
        for frame in 0..<Int(input.frameLength) {
            let gain = sound.gain(at: Double(start + AVAudioFramePosition(frame)) / rate)
            for channel in 0..<Int(input.format.channelCount) {
                target[channel][frame] = source[channel][frame] * gain
            }
        }
    }
}
#endif
