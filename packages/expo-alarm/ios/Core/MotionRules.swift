import Foundation

/// What the phone was doing from `start` until the next one of these.
struct Motion: Equatable, Sendable {
    enum Kind: Sendable {
        /// Walking or running
        case steps
        case still
        /// Any other movement, or not known
        case other
    }

    var kind: Kind
    var start: Date
}

/// What the phone's motion says about a morning. Nil is unknown, and never means "stayed in bed".
struct MotionResult: Equatable, Sendable {
    var firstStepsAt: Date?
    var wentBackAt: Date?
}

enum MotionRules {
    /// How long the phone has to lie still after the alarm is over. Nothing is known before that.
    static let backToBed: TimeInterval = 20 * 60
    /// Time to walk back and put the phone down.
    static let settling: TimeInterval = 2 * 60

    static func result(rangAt: Date, upAt: Date, motions: [Motion]) -> MotionResult {
        let end = upAt.addingTimeInterval(backToBed)
        let motions = motions.filter { $0.start < end }.sorted { $0.start < $1.start }
        let ends = motions.dropFirst().map(\.start) + [end]

        // Without steps the phone may have stayed on the nightstand, so its lying still says nothing
        guard
            let steps = zip(motions, ends).first(where: { $0.kind == .steps && $1 > rangAt })?.0
        else { return MotionResult() }

        var result = MotionResult(firstStepsAt: max(steps.start, rangAt))
        // One rest may come in several parts, as the phone gets more sure of it
        let rest = motions.reversed().prefix { $0.kind == .still }.last
        if let rest, rest.start <= upAt.addingTimeInterval(settling) {
            result.wentBackAt = max(rest.start, upAt)
        }
        return result
    }
}
