import UIKit
import UserNotifications

/// Keeps the notifications that iOS has waiting in line with what `AlarmRules.notices` asks for.
@MainActor
final class RingNotices {
    private static let prefix = "ring-"
    private static let timeKey = "at"

    private let center = UNUserNotificationCenter.current()
    /// Not carried out yet. Only the newest counts.
    private var wanted: (notices: [RingNotice], ringing: Set<UUID>)?
    private var work: Task<Void, Never>?

    // MARK: - Permission

    var authorization: UNAuthorizationStatus {
        get async { await center.notificationSettings().authorizationStatus }
    }

    /// iOS shows its question only the first time.
    func requestAuthorization() async throws -> UNAuthorizationStatus {
        _ = try await center.requestAuthorization(options: [.alert, .sound])
        return await authorization
    }

    // MARK: - Notices

    /// - Parameter ringing: The alarms that ring now. What was shown for any other is taken away.
    func set(_ notices: [RingNotice], ringing: Set<UUID>) {
        wanted = (notices, ringing)
        guard work == nil else { return }
        // Often called from a button on the Lock Screen, after which iOS suspends the app
        let assertion = UIApplication.shared.beginBackgroundTask()
        work = Task {
            while let next = wanted {
                wanted = nil
                await carryOut(next.notices, ringing: next.ringing)
            }
            work = nil
            UIApplication.shared.endBackgroundTask(assertion)
        }
    }

    private func carryOut(_ notices: [RingNotice], ringing: Set<UUID>) async {
        let waiting = await center.pendingNotificationRequests().filter { $0.identifier.hasPrefix(Self.prefix) }
        let shown = await center.deliveredNotifications().map(\.request.identifier)
        let kept = Set(ringing.map { Self.prefix + $0.uuidString })
        center.removeDeliveredNotifications(
            withIdentifiers: shown.filter { $0.hasPrefix(Self.prefix) && !kept.contains($0) })

        let requests = notices.map(Self.request)
        let names = Set(requests.map(\.identifier))
        center.removePendingNotificationRequests(
            withIdentifiers: waiting.map(\.identifier).filter { !names.contains($0) })

        guard await authorization == .authorized else { return }
        let old = Dictionary(waiting.map { ($0.identifier, $0.content) }, uniquingKeysWith: { _, last in last })
        for request in requests {
            // A main alarm keeps its ID from one day to the next, so the time counts too
            if let content = old[request.identifier], content.title == request.content.title,
                content.userInfo[Self.timeKey] as? Double == request.content.userInfo[Self.timeKey] as? Double
            {
                continue
            }
            do { try await center.add(request) } catch {
                // The alarm itself is set
                NSLog("[ExpoAlarm] Could not set a notification: %@", String(describing: error))
            }
        }
    }

    private static func request(_ notice: RingNotice) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = notice.title
        content.body = notice.body
        content.sound = .default
        // Gets through a Focus, if the user allows that
        content.interruptionLevel = .timeSensitive
        content.userInfo = [timeKey: notice.at.timeIntervalSince1970]

        let trigger: UNNotificationTrigger =
            if notice.followsClock {
                UNCalendarNotificationTrigger(
                    dateMatching: Calendar.current.dateComponents(
                        [.year, .month, .day, .hour, .minute, .second], from: notice.at), repeats: false)
            } else {
                UNTimeIntervalNotificationTrigger(
                    timeInterval: max(1, notice.at.timeIntervalSinceNow), repeats: false)
            }
        return UNNotificationRequest(
            identifier: prefix + notice.id.uuidString, content: content, trigger: trigger)
    }
}
