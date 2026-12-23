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
    var hasChallenge: Bool
}

/// A one-off alarm that brings the main one back: a snooze, or the re-ring
/// when a challenge is not finished in time.
struct FollowUp: Codable, Equatable, Sendable {
    var id: UUID
    var at: Date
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
    var followUp: FollowUp?

    var isOneTime: Bool { plan.repeatDays.isEmpty }
}

/// Which of an alarm's rings a button press belongs to.
enum Ring: String, Codable, Sendable {
    case main, followUp
}

/// The button next to Stop. AlarmKit allows only one.
enum SecondButton: String, Codable, Sendable {
    case snooze, startChallenge, none
}

/// Something to do in AlarmKit. Effects must run in order: a new ring is always
/// set before the current one is silenced, so there is never a moment with none.
enum AlarmEffect: Equatable, Sendable {
    case scheduleMain(UUID, AlarmPlan, SecondButton)
    case scheduleFollowUp(FollowUp, AlarmPlan, SecondButton)
    /// Stop the alarm if it is ringing. A repeating alarm keeps its schedule.
    case silence(UUID)
    case cancel(UUID)
}
