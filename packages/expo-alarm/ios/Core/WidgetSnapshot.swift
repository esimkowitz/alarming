import Foundation

/// The days in a row on which someone got up for an alarm.
struct Streak: Codable, Equatable, Sendable {
    var current = 0
    var longest = 0
    /// The last day counted, such as "2026-12-22".
    var day: String?
    /// Whether they got up that day.
    var dayUp = false

    /// Counts the mornings the app has not copied yet. A widget would otherwise be behind after a
    /// morning on which the app was never opened, as with an alarm without a challenge.
    ///
    /// - Parameter log: What the app has not copied, oldest first.
    func adding(_ log: [WakeEvent]) -> Streak {
        var order: [UUID] = []
        let mornings = Dictionary(grouping: log) { event in
            if !order.contains(event.morning) { order.append(event.morning) }
            return event.morning
        }

        var streak = self
        for events in order.compactMap({ mornings[$0] }) {
            let kinds = Set(events.map(\.kind))
            let up: Bool
            // Missed also after getting up, when nobody answers the wake-up check
            if kinds.contains(.missed) {
                up = false
            } else if kinds.contains(.up) {
                up = true
            } else if kinds.contains(.switchedOff) {
                up = false
            } else {
                continue
            }
            streak.count(Self.day(of: events[0]), up: up)
        }
        return streak
    }

    private mutating func count(_ date: String, up: Bool) {
        if let day, date < day { return }
        if date == day {
            // Getting up for one alarm of a day is enough
            guard up, !dayUp else { return }
            current += 1
        } else {
            current = up ? current + 1 : 0
        }
        day = date
        dayUp = up
        longest = max(longest, current)
    }

    /// What the calendar showed where the alarm rang.
    private static func day(of event: WakeEvent) -> String {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: event.utcOffsetMinutes * 60) ?? .gmt
        let parts = calendar.dateComponents([.year, .month, .day], from: event.at)
        return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
    }
}

/// What the widgets and the Control Center switch show. The app writes it to the App Group, and the
/// widget extension only reads it: this file is compiled into both, through a link in
/// targets/widgets.
struct WidgetSnapshot: Codable, Equatable, Sendable {
    struct Alarm: Codable, Equatable, Sendable, Identifiable {
        var id: String
        var title: String
        var hour: Int
        var minute: Int
        var isOn: Bool
    }

    struct Ring: Codable, Equatable, Sendable {
        var title: String
        var at: Date
        /// Set for a time of day, not for a snooze that counts down.
        var followsClock: Bool?
        /// Of an alarm that rings once.
        var isOnlyOne: Bool?
    }

    var alarms: [Alarm] = []
    /// Soonest first.
    var rings: [Ring] = []
    var streak = Streak()
    /// The time zone the rings were worked out in.
    var zone: String?

    /// The same clock times where the phone is now.
    func moved(to calendar: Calendar, now: Date = .now) -> WidgetSnapshot {
        guard let zone, let old = TimeZone(identifier: zone), old != calendar.timeZone else { return self }
        var from = calendar
        from.timeZone = old
        var moved = self
        moved.zone = calendar.timeZone.identifier
        moved.rings = rings.map { ring in
            guard ring.followsClock == true else { return ring }
            var ring = ring
            if ring.isOnlyOne == true {
                // Rings the next time the clock shows it, on whichever day. One in the past has rung.
                guard ring.at > now else { return ring }
                let time = from.dateComponents([.hour, .minute], from: ring.at)
                ring.at = calendar.nextDate(after: now, matching: time, matchingPolicy: .nextTime) ?? ring.at
            } else {
                let time = from.dateComponents([.year, .month, .day, .hour, .minute], from: ring.at)
                ring.at = calendar.date(from: time) ?? ring.at
            }
            return ring
        }.sorted { $0.at < $1.at }
        return moved
    }

    /// The first ring still to come.
    func nextRing(after date: Date) -> Ring? {
        rings.first { $0.at > date }
    }

    /// When a widget has to draw again: now, as each alarm rings, and at midnight on the day of a ring
    /// and the day before, as those change what the day is called.
    func dates(from now: Date, in calendar: Calendar) -> [Date] {
        let changes = rings.map(\.at).filter { $0 > now }.prefix(20).flatMap { ring in
            let day = calendar.startOfDay(for: ring)
            return [calendar.date(byAdding: .day, value: -1, to: day), day, ring].compactMap(\.self)
        }
        return [now] + Set(changes).filter { $0 > now }.sorted()
    }

    static let key = "widgetSnapshot"

    static func load(from defaults: UserDefaults?) -> WidgetSnapshot {
        defaults?.data(forKey: key).flatMap { try? JSONDecoder().decode(Self.self, from: $0) } ?? Self()
    }
}
