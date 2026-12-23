import Foundation

/// One thing that happened to an alarm, for the history. The app copies these
/// into its database, as it may be closed when they happen.
struct WakeEvent: Codable, Equatable, Sendable {
    enum Kind: String, Codable, Sendable {
        /// Also after a snooze, a challenge that took too long, and for the wake-up check.
        case rang
        case snoozed
        /// Stop was pressed, but a challenge or the wake-up check is still to be done.
        case stopped
        /// One challenge is finished.
        case solved
        /// The alarm itself is over. The wake-up check may follow.
        case up
        /// The wake-up check was answered.
        case awake
        /// Nobody answered, or came back.
        case missed
        /// Switched off, changed or deleted before it was over.
        case switchedOff
    }

    var id = UUID()
    /// The same for everything from the first ring until the alarm is over.
    var morning: UUID
    var alarmId: String
    var label: String
    var kind: Kind
    var at: Date
    /// So that 7:00 stays 7:00 after a flight.
    var utcOffsetMinutes: Int
    /// Which challenge was solved, counting from 0.
    var number: Int?
    /// What the app wants to remember about solving it. Only passed on.
    var details: String?
}
