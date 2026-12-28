#if canImport(AVFAudio)
import AVFAudio
import Foundation
import Testing
@testable import ExpoAlarmCore

/// Writes real sound files, so it only runs on a Mac.
@Suite struct WritingSounds {
    private let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    private var library: SoundLibrary { SoundLibrary(originals: folder, folder: folder.appending(path: "Sounds")) }

    /// Two seconds of a steady tone at half of full scale.
    init() throws {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let format = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 1)!
        let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 88200)!
        buffer.frameLength = 88200
        for i in 0..<88200 { buffer.floatChannelData![0][i] = 0.5 * sin(Float(i) * 0.0627) }
        let file = try AVAudioFile(
            forWriting: folder.appending(path: "tone.wav"),
            settings: [
                AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1,
                AVLinearPCMBitDepthKey: 16,
            ])
        try file.write(from: buffer)
    }

    private func sound(_ volume: Int, fade: Int = 0) -> RingSound {
        RingSound(source: "tone.wav", volume: volume, fadeInSeconds: fade)
    }

    /// The loudest sample in the half second from `time`, and the file's length in seconds.
    private func measure(_ name: String, at time: Double) throws -> (peak: Float, length: Double) {
        let file = try AVAudioFile(forReading: folder.appending(path: "Sounds/\(name)"))
        let rate = file.processingFormat.sampleRate
        file.framePosition = AVAudioFramePosition(time * rate)
        let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(rate / 2))!
        try file.read(into: buffer, frameCount: buffer.frameCapacity)
        let samples = UnsafeBufferPointer(start: buffer.floatChannelData![0], count: Int(buffer.frameLength))
        return (samples.map(abs).max() ?? 0, Double(file.length) / rate)
    }

    @Test func aQuieterSoundIsScaledAndKeepsItsLength() throws {
        try library.prepare(sound(60))
        let (peak, length) = try measure(sound(60).fileName, at: 1)
        #expect(abs(peak - 0.5 * sound(60).gain(at: 0)) < 0.01)
        #expect(abs(length - 2) < 0.001)
    }

    @Test func silenceIsSilentAndIsKept() throws {
        let name = try library.silence()
        let (peak, length) = try measure(name, at: 0)
        #expect(peak == 0)
        #expect(length >= 1)

        library.removeAll(except: [])
        #expect(FileManager.default.fileExists(atPath: folder.appending(path: "Sounds/\(name)").path))
        #expect(try library.silence() == name)
    }

    @Test func aFadeStartsQuietAndOutlastsTheAlarm() throws {
        try library.prepare(sound(100, fade: 10))
        let name = sound(100, fade: 10).fileName
        let start = try measure(name, at: 0)
        let middle = try measure(name, at: 5)
        let end = try measure(name, at: 60)
        #expect(start.peak < 0.05)
        #expect(start.peak < middle.peak && middle.peak < end.peak)
        #expect(abs(end.peak - 0.5) < 0.05)
        #expect(start.length >= RingSound.longestRing)
    }

    @Test func theOriginalIsNotCopied() throws {
        try library.prepare(sound(100))
        #expect(library.playableName(sound(100)) == "tone.wav")
        #expect(!FileManager.default.fileExists(atPath: folder.appending(path: "Sounds/tone.wav").path))
    }

    @Test func fallsBackToTheOriginalWhenTheCopyIsMissing() {
        #expect(library.playableName(sound(60)) == "tone.wav")
    }

    /// An alarm set before an update may name a sound that the update removed.
    @Test func aMissingSoundIsReplacedByArgon() throws {
        try FileManager.default.copyItem(
            at: folder.appending(path: "tone.wav"), to: folder.appending(path: "argon.wav"))
        let gone = RingSound(source: "gone.wav", volume: 100, fadeInSeconds: 0)
        #expect(library.playableName(gone) == "argon.wav")
        #expect(library.playableURL(gone) == folder.appending(path: "argon.wav"))
    }

    @Test func aMissingSoundKeepsItsVolume() throws {
        try FileManager.default.copyItem(
            at: folder.appending(path: "tone.wav"), to: folder.appending(path: "argon.wav"))
        let gone = RingSound(source: "gone.wav", volume: 60, fadeInSeconds: 0)
        try library.prepare(gone)
        #expect(library.playableName(gone) == gone.fileName)
        let (peak, _) = try measure(gone.fileName, at: 1)
        #expect(abs(peak - 0.5 * gone.gain(at: 0)) < 0.01)
    }

    @Test func anUnknownSoundHasNoNameWithoutArgon() {
        #expect(library.playableName(RingSound(source: "gone.wav", volume: 100, fadeInSeconds: 0)) == nil)
    }

    @Test func cleanupDeletesOnlyUnusedCopies() throws {
        try library.prepare(sound(60))
        try library.prepare(sound(40))
        let other = folder.appending(path: "Sounds/not-ours.wav")
        try Data().write(to: other)

        library.removeAll(except: [sound(60)])

        #expect(library.playableName(sound(60)) == sound(60).fileName)
        #expect(library.playableName(sound(40)) == "tone.wav")
        #expect(FileManager.default.fileExists(atPath: other.path))
    }
}
#endif
