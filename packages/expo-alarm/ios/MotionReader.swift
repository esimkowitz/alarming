import CoreMotion

/// Reads the phone's motion history, which iOS keeps for seven days. Reads only what one morning
/// needs, and `MotionRules` decides what it means.
enum MotionReader {
    /// `unavailable` also for an iPhone whose owner may not decide this.
    static var authorization: String {
        guard CMMotionActivityManager.isActivityAvailable() else { return "unavailable" }
        return switch CMMotionActivityManager.authorizationStatus() {
        case .authorized: "authorized"
        case .denied: "denied"
        case .restricted: "unavailable"
        case .notDetermined: "notDetermined"
        @unknown default: "unavailable"
        }
    }

    /// Core Motion has no request of its own: iOS asks at the first read.
    static func requestAuthorization() async -> String {
        if authorization == "notDetermined" {
            _ = try? await motions(from: .now.addingTimeInterval(-60), to: .now)
        }
        return authorization
    }

    static func read(rangAt: Date, upAt: Date) async throws -> MotionResult {
        let end = upAt.addingTimeInterval(MotionRules.backToBed)
        return MotionRules.result(
            rangAt: rangAt, upAt: upAt, motions: try await motions(from: rangAt, to: end))
    }

    private static func motions(from start: Date, to end: Date) async throws -> [Motion] {
        let manager = CMMotionActivityManager()
        return try await withCheckedThrowingContinuation { continuation in
            manager.queryActivityStarting(from: start, to: end, to: OperationQueue()) {
                activities, error in
                // Keeps the manager until it has answered
                _ = manager
                if let error {
                    continuation.resume(throwing: error)
                } else {
                    continuation.resume(returning: (activities ?? []).map(Motion.init))
                }
            }
        }
    }
}

extension Motion {
    init(_ activity: CMMotionActivity) {
        let kind: Kind =
            if activity.walking || activity.running {
                .steps
            } else if activity.stationary && !activity.automotive {
                .still
            } else {
                .other
            }
        self.init(kind: kind, start: activity.startDate)
    }
}
