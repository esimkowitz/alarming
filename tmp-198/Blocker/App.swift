import ActivityKit
import SwiftUI

/// -blocker start|end, -score <number>
@main
struct BlockerApp: App {
    @State private var status = "working"
    var body: some Scene {
        WindowGroup {
            Text(status).accessibilityIdentifier("status").task { await run() }
        }
    }

    private func run() async {
        let defaults = UserDefaults.standard
        for activity in Activity<BlockerAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) }
        guard defaults.string(forKey: "blocker") == "start" else {
            status = "done"
            NSLog("[LAB198] %@ done", Bundle.main.bundleIdentifier ?? "")
            return
        }
        do {
            try await Task.sleep(for: .seconds(1))
            _ = try Activity.request(
                attributes: BlockerAttributes(name: Bundle.main.bundleIdentifier ?? ""),
                content: .init(state: .init(end: .now + 3600), staleDate: nil, relevanceScore: defaults.double(forKey: "score")))
            status = "done"
        } catch { status = "failed \(error)" }
        NSLog("[LAB198] %@ %@", Bundle.main.bundleIdentifier ?? "", status)
    }
}
