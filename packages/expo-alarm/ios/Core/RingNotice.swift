import Foundation

/// A notification a few seconds after a ring, for someone who is using their phone. iOS shows a ringing
/// alarm there as a Live Activity, and keeps it waiting without a sound while two other apps have one:
/// see `Backup`. The app cannot tell, so every ring has a notice, which goes once someone answers.
struct RingNotice: Equatable, Sendable {
    /// Of the AlarmKit alarm that it belongs to.
    var id: UUID
    var title: String
    var body: String
    var at: Date
    /// Whether it comes at this time of day rather than at this exact moment, as its alarm does.
    var followsClock: Bool
}

extension AlarmRules {
    /// Time to answer an alarm that does ring.
    static let noticeDelay: TimeInterval = 5
    /// iOS keeps only the 64 soonest notifications of an app.
    static let mostNotices = 60

    /// Every notice that should be waiting now, soonest first. That of a ring under way stays until it has come,
    /// as iOS wakes the app when an alarm goes off. An answer changes the record, which takes it away.
    func notices(_ records: [AlarmRecord]) -> [RingNotice] {
        let all = records.filter { $0.phase != .finished }.flatMap { record in
            var rings: [RingNotice] = []
            func add(_ id: UUID, at: Date, followsClock: Bool, isCheck: Bool) {
                guard at + Self.noticeDelay > now else { return }
                rings.append(
                    RingNotice(
                        id: id, title: isCheck ? "Still up?" : record.plan.label,
                        body: isCheck ? "Tap to answer." : "Your alarm is ringing. Tap to open it.",
                        at: at + Self.noticeDelay, followsClock: followsClock))
            }
            if let begun = unansweredRing(record), begun + Self.noticeDelay > now {
                add(record.mainID, at: begun, followsClock: true, isCheck: false)
            } else if !record.isOneTime || (record.phase == .idle && record.mainDue > now),
                // A one-time alarm that has rung does not ring by itself again
                let due = nextRing(record)
            {
                add(record.mainID, at: due, followsClock: true, isCheck: false)
            }
            if let followUp = record.followUp {
                add(followUp.id, at: followUp.at, followsClock: false, isCheck: record.isChecking)
            }
            for backup in record.backups {
                add(
                    backup.id, at: backup.at, followsClock: backup.followsLocalTime,
                    isCheck: backup.ring == .followUp && record.isChecking)
            }
            return rings
        }
        return Array(all.sorted { $0.at < $1.at }.prefix(Self.mostNotices))
    }
}
