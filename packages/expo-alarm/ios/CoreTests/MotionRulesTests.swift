import Foundation
import Testing

@testable import ExpoAlarmCore

struct MotionRulesTests {
    private let rang = Date(timeIntervalSince1970: 1_800_000_000)
    /// Four minutes after the ring
    private var up: Date { at(4) }

    private func at(_ minutes: Double) -> Date {
        rang.addingTimeInterval(minutes * 60)
    }

    /// Each kind of motion lasts until the next.
    private func result(_ motions: (Double, Motion.Kind)...) -> MotionResult {
        MotionRules.result(
            rangAt: rang, upAt: up, motions: motions.map { Motion(kind: $0.1, start: at($0.0)) })
    }

    @Test("Someone is out of bed at the first steps after the ring")
    func firstSteps() {
        #expect(result((-300, .still), (1, .other), (2, .steps), (3, .still), (4, .steps)).firstStepsAt == at(2))
    }

    @Test("Someone who walks when it rings is out of bed already")
    func walkingAlready() {
        #expect(result((-5, .steps)).firstStepsAt == rang)
    }

    @Test("Steps before the ring do not count")
    func stepsBefore() {
        #expect(result((-10, .steps), (-5, .still)).firstStepsAt == nil)
    }

    @Test("Steps long after the alarm do not count")
    func stepsTooLate() {
        #expect(result((-300, .still), (25, .steps)) == MotionResult())
    }

    @Test("A phone that lies still after some steps went back to bed")
    func wentBack() {
        #expect(result((-300, .still), (2, .steps), (3, .still)).wentBackAt == up)
        #expect(result((-300, .still), (2, .steps), (5, .still)).wentBackAt == at(5))
    }

    @Test("Lying still for less than 20 minutes is not going back to bed")
    func movedAgain() {
        #expect(result((2, .steps), (4, .still), (23, .steps)).wentBackAt == nil)
        #expect(result((2, .steps), (4, .still), (23, .other)).wentBackAt == nil)
    }

    @Test("Lying still only later is not going back to bed")
    func stillLater() {
        #expect(result((2, .steps), (7, .still)).wentBackAt == nil)
    }

    @Test("Lying still can come in several parts")
    func stillInParts() {
        #expect(result((2, .steps), (3, .still), (12, .still), (20, .still)).wentBackAt == up)
    }

    @Test("Without any steps nothing is known: the phone may have stayed on the nightstand")
    func noSteps() {
        #expect(result((-300, .still)) == MotionResult())
    }

    @Test("Without any motion data nothing is known")
    func noData() {
        #expect(result() == MotionResult())
    }

    @Test("The order of the data does not matter")
    func unsorted() {
        #expect(result((3, .still), (2, .steps)).wentBackAt == up)
    }
}
