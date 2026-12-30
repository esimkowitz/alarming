import AlarmKit
import SwiftUI

struct BareDetails: AlarmMetadata {}

/// Only AlarmKit: no widget extension, and no support for Live Activities in its Info.plist.
@main
struct BareApp: App {
    @State private var status = "working"
    var body: some Scene {
        WindowGroup {
            Text(status).accessibilityIdentifier("status").task {
                do { status = try await run() } catch { status = "failed \(error)" }
                NSLog("[LAB198] bare status %@", status)
            }
        }
    }

    private func run() async throws -> String {
        let defaults = UserDefaults.standard
        let manager = AlarmManager.shared
        let seconds = defaults.double(forKey: "seconds")
        NSLog("[LAB198] begin %@ mode bare", defaults.string(forKey: "name") ?? "")
        switch defaults.string(forKey: "lab") ?? "" {
        case "ask": return "done \(try await manager.requestAuthorization())"
        case "settings":
            await UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!)
            return "done"
        case "clean":
            for alarm in try manager.alarms { try? manager.stop(id: alarm.id); try? manager.cancel(id: alarm.id) }
            return "done"
        case "burst": try await set([0, 0, 1, 2].map { seconds + $0 })
        default: try await set([seconds])
        }
        return "done \(Date.now.timeIntervalSince1970 + seconds)"
    }

    private func set(_ times: [Double]) async throws {
        for time in times {
            let attributes = AlarmAttributes<BareDetails>(
                presentation: AlarmPresentation(alert: .init(title: "Bare alarm")), tintColor: .blue)
            _ = try await AlarmManager.shared.schedule(
                id: UUID(), configuration: .alarm(schedule: .fixed(.now + time), attributes: attributes))
        }
    }
}
