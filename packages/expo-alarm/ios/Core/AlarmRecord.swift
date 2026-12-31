import Foundation

/// Everything the user chose for an alarm, as far as ringing it is concerned.
struct AlarmPlan: Codable, Equatable, Sendable {
    var id: String
    var label: String
    var hour: Int
    var minute: Int
    /// 0 = Sunday to 6 = Saturday. Empty for a one-time alarm.
    var repeatDays: [Int]
    /// File name of the sound, including its extension.
    var sound: String
    var snoozeMinutes: Int
    var maxSnoozes: Int
    /// How many challenges have to be finished, one after the other. 0 for none.
    var challengeCount: Int
    /// Percent of the sound's own level.
    var volume = 100
    /// 0 rings at `volume` straight away.
    var fadeInSeconds = 0
    /// Whether the app keeps playing the sound while the challenge is open.
    var soundInChallenge = false
    /// How long after the alarm is over to ask whether the user is still awake.
    /// 0 does not ask.
    var wakeCheckMinutes = 0

    var hasChallenge: Bool { challengeCount > 0 }
}

extension AlarmPlan {
    private enum OldKeys: String, CodingKey {
        case hasChallenge
    }

    /// Reads alarms saved by older versions, which lack the newer settings.
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        let hadChallenge =
            try decoder.container(keyedBy: OldKeys.self)
            .decodeIfPresent(Bool.self, forKey: .hasChallenge) ?? false
        self.init(
            id: try values.decode(String.self, forKey: .id),
            label: try values.decode(String.self, forKey: .label),
            hour: try values.decode(Int.self, forKey: .hour),
            minute: try values.decode(Int.self, forKey: .minute),
            repeatDays: try values.decode([Int].self, forKey: .repeatDays),
            sound: try values.decode(String.self, forKey: .sound),
            snoozeMinutes: try values.decode(Int.self, forKey: .snoozeMinutes),
            maxSnoozes: try values.decode(Int.self, forKey: .maxSnoozes),
            challengeCount: try values.decodeIfPresent(Int.self, forKey: .challengeCount) ?? (hadChallenge ? 1 : 0),
            volume: try values.decodeIfPresent(Int.self, forKey: .volume) ?? 100,
            fadeInSeconds: try values.decodeIfPresent(Int.self, forKey: .fadeInSeconds) ?? 0,
            soundInChallenge: try values.decodeIfPresent(Bool.self, forKey: .soundInChallenge) ?? false,
            wakeCheckMinutes: try values.decodeIfPresent(Int.self, forKey: .wakeCheckMinutes) ?? 0)
    }
}

/// A one-off alarm that brings the main one back: a snooze, or the re-ring
/// when a challenge is not finished in time.
struct FollowUp: Codable, Equatable, Sendable {
    var id: UUID
    var at: Date
}

/// Another alarm shortly after a ring, in case nobody answers it. If the phone
/// is unlocked when an alarm rings, locking it cuts the sound without pressing
/// Stop, and iOS does not tell the app.
///
/// An unlocked phone may also not ring at all: while two other apps fill the Dynamic Island with their
/// Live Activities, iOS keeps an alarm waiting for a place there, without a sound. A backup rings
/// once the phone is locked, so several follow each other.
struct Backup: Codable, Equatable, Sendable {
    var id: UUID
    var at: Date
    /// The ring this stands in for. Its buttons do the same.
    var ring: Ring
    /// Whether to ring at this time of day rather than at this exact moment, so
    /// that it stays behind its alarm when the time zone changes.
    var followsLocalTime: Bool
}

/// Where an alarm is in its life. Saved, so it survives the app being killed.
///
/// "Ringing" is missing on purpose: iOS does not tell a background app that an
/// alarm started ringing, so it has to be asked for when needed.
enum AlarmPhase: String, Codable, Sendable {
    /// Waiting for its next time.
    case idle
    case snoozed
    /// Stop was pressed and the challenge is not finished.
    case challenge
    /// Waiting to ask whether the user is still awake, or ringing to ask it.
    case check
    /// Stop was pressed on that ring and the question is not answered.
    case asking
    /// A one-time alarm that is done, until the app has recorded that.
    case finished
}

struct AlarmRecord: Codable, Equatable, Sendable {
    var plan: AlarmPlan
    /// The AlarmKit alarm that follows the user's schedule.
    var mainID: UUID
    /// When that alarm was next due at the time it was set.
    var mainDue: Date
    var phase: AlarmPhase = .idle
    var snoozesUsed = 0
    /// Finished since the alarm rang. They stay finished when it rings again.
    var challengesDone = 0
    /// The challenge's sound as switched on the challenge page. Nil follows the alarm. Until it rings again.
    var soundChoice: Bool?
    var followUp: FollowUp?
    /// For the ring that comes next, or is sounding now.
    var backup: Backup?
    /// The ones after that, in case the phone is not locked by then.
    var laterBackups: [Backup] = []
    /// Ties together what is logged from a ring until the alarm is over. Nil in between.
    var morning: UUID?
    /// The last ring that is in the log, or when the alarm was set.
    var loggedUntil: Date
    /// The time zone that `mainDue` and `loggedUntil` were worked out in. Nil from older versions.
    var zone: String?

    var isOneTime: Bool { plan.repeatDays.isEmpty }

    var backups: [Backup] { [backup].compactMap(\.self) + laterBackups }

    /// How many challenges stand between a ring and the end of the alarm. One without any asks for an
    /// easy one once its snoozes are used up. An alarm with snooze off has none to use up.
    var challengeCount: Int {
        if plan.hasChallenge { return plan.challengeCount }
        return plan.maxSnoozes > 0 && snoozesUsed >= plan.maxSnoozes ? 1 : 0
    }

    /// Whether the app plays the alarm's sound while it waits for an answer.
    var soundsInChallenge: Bool { soundChoice ?? plan.soundInChallenge }

    /// Whether the app is waiting for the user to do something on screen.
    var needsAnswer: Bool { phase == .challenge || phase == .asking }

    /// Whether its next ring, or the one sounding now, is the wake-up check.
    var isChecking: Bool { phase == .check || phase == .asking }
}

extension AlarmRecord {
    /// Reads alarms saved by older versions, which lack the newer fields.
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        self.init(
            plan: try values.decode(AlarmPlan.self, forKey: .plan),
            mainID: try values.decode(UUID.self, forKey: .mainID),
            mainDue: try values.decode(Date.self, forKey: .mainDue),
            phase: try values.decode(AlarmPhase.self, forKey: .phase),
            snoozesUsed: try values.decode(Int.self, forKey: .snoozesUsed),
            challengesDone: try values.decodeIfPresent(Int.self, forKey: .challengesDone) ?? 0,
            soundChoice: try values.decodeIfPresent(Bool.self, forKey: .soundChoice),
            followUp: try values.decodeIfPresent(FollowUp.self, forKey: .followUp),
            backup: try values.decodeIfPresent(Backup.self, forKey: .backup),
            laterBackups: try values.decodeIfPresent([Backup].self, forKey: .laterBackups) ?? [],
            morning: try values.decodeIfPresent(UUID.self, forKey: .morning),
            loggedUntil: try values.decodeIfPresent(Date.self, forKey: .loggedUntil) ?? .now,
            zone: try values.decodeIfPresent(String.self, forKey: .zone))
    }
}

/// Which of an alarm's rings a button press belongs to.
enum Ring: String, Codable, Sendable {
    case main, followUp
}

/// The button next to Stop. AlarmKit allows only one.
enum SecondButton: Sendable {
    case snooze, startChallenge, none
    /// No button, but Stop opens the app to ask whether the user is awake.
    case wakeCheck
}

/// Something to do in AlarmKit. Effects must run in order: a new ring is always
/// set before the current one is silenced, so there is never a moment with none.
enum AlarmEffect: Equatable, Sendable {
    case scheduleMain(UUID, AlarmPlan, SecondButton, RingSound)
    case scheduleFollowUp(FollowUp, AlarmPlan, SecondButton, RingSound)
    /// An extra. Failing to set it must not get in the way of anything else.
    case scheduleBackup(Backup, AlarmPlan, SecondButton)
    /// Stop the alarm if it is ringing. A repeating alarm keeps its schedule.
    case silence(UUID)
    case cancel(UUID)
    /// Comes after an alarm's other effects, and cannot fail.
    case log(WakeEvent)
}
