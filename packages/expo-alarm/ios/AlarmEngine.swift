import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import UIKit

/// Saved by AlarmKit with each alarm, for a Live Activity to use.
struct AlarmDetails: AlarmMetadata {
    var alarmId: String
    var ring: Ring
}

/// What the app should be showing because of an alarm, if anything.
struct AlarmSession: Equatable {
    enum Phase: String { case ringing, challenge }

    var alarmId: String
    var phase: Phase
    var snoozesLeft: Int
    /// When the alarm rings again unless the challenge is finished.
    var deadline: Date?
}

/// Carries out the decisions made by `AlarmRules` in AlarmKit, and remembers
/// where each alarm is.
///
/// Everything here must work without JavaScript: iOS starts the app in the
/// background to run a Lock Screen button, and JavaScript may load later or
/// not at all.
@MainActor
final class AlarmEngine {
    static let shared = AlarmEngine()

    var onSessionChange: ((AlarmSession?) -> Void)?

    private let manager = AlarmManager.shared
    private let store = AlarmStore()
    private var records: [AlarmRecord]
    private var lastWork: Task<Void, Never>?
    private var lastSession: AlarmSession?

    private init() {
        records = store.load()

        Task {
            for await _ in manager.alarmUpdates { publishSession() }
        }
        observe(UIApplication.didEnterBackgroundNotification) { $0.leaveApp(&$1) }
        observe(UIApplication.willEnterForegroundNotification) { engine, record in
            // Opening the app while the alarm rings should show it ringing
            engine.isRinging(record) ? [] : engine.rules.extendChallenge(&record)
        }
    }

    // MARK: - Permission

    var authorization: AlarmManager.AuthorizationState { manager.authorizationState }

    func requestAuthorization() async throws -> AlarmManager.AuthorizationState {
        try await manager.requestAuthorization()
    }

    // MARK: - Alarms

    func set(_ plan: AlarmPlan) async throws {
        try await inOrder {
            let index = self.records.firstIndex { $0.plan.id == plan.id }
            let result = self.rules.set(plan, replacing: index.map { self.records[$0] })
            // Save only once iOS has the alarm, so a failure leaves the old one in place
            try await self.run(result.effects)
            self.records.removeAll { $0.plan.id == plan.id }
            self.records.append(result.record)
        }
    }

    func remove(_ id: String) async throws {
        try await inOrder {
            guard let record = self.records.first(where: { $0.plan.id == id }) else { return }
            self.records.removeAll { $0.plan.id == id }
            try await self.run(self.rules.remove(record))
        }
    }

    /// Returns the one-time alarms that are done and should be switched off.
    func sync(_ plans: [AlarmPlan]) async throws -> [String] {
        try await inOrder {
            let alarms = try self.manager.alarms
            let result = self.rules.sync(
                plans: plans, records: self.records,
                live: Set(alarms.map(\.id)),
                ringing: Set(alarms.filter { $0.state == .alerting }.map(\.id)))
            self.records = result.records
            try await self.run(result.effects)
            return result.finished
        }
    }

    // MARK: - Buttons

    /// - Parameter ring: Which ring was stopped. Nil finds the one ringing now.
    func stop(_ id: String, ring: Ring? = nil) async throws {
        try await update(id) { $0.stop(&$1, ring: ring ?? self.currentRing($1)) }
    }

    func snooze(_ id: String, ring: Ring? = nil) async throws {
        try await update(id) { $0.snooze(&$1, ring: ring ?? self.currentRing($1)) }
    }

    func extendChallenge(_ id: String) async throws {
        try await update(id) { $0.extendChallenge(&$1) }
    }

    func complete(_ id: String) async throws {
        try await update(id) { $0.complete(&$1) }
    }

    // MARK: - Session

    var session: AlarmSession? {
        for record in records where isRinging(record) {
            let ring = currentRing(record)
            let used = ring == .main ? 0 : record.snoozesUsed
            let canSnooze = ring == .main || record.phase != .challenge
            return AlarmSession(
                alarmId: record.plan.id, phase: .ringing,
                snoozesLeft: canSnooze ? max(0, record.plan.maxSnoozes - used) : 0)
        }
        guard let record = records.first(where: { $0.phase == .challenge }) else { return nil }
        return AlarmSession(
            alarmId: record.plan.id, phase: .challenge, snoozesLeft: 0, deadline: record.followUp?.at)
    }

    private func publishSession() {
        let session = session
        guard session != lastSession else { return }
        lastSession = session
        onSessionChange?(session)
    }

    private func isRinging(_ id: UUID?) -> Bool {
        guard let id, let alarms = try? manager.alarms else { return false }
        return alarms.contains { $0.id == id && $0.state == .alerting }
    }

    private func isRinging(_ record: AlarmRecord) -> Bool {
        isRinging(record.mainID) || isRinging(record.followUp?.id)
    }

    private func currentRing(_ record: AlarmRecord) -> Ring {
        isRinging(record.mainID) ? .main : .followUp
    }

    // MARK: - Doing the work

    private var rules: AlarmRules { AlarmRules(now: .now) }

    private func update(
        _ id: String, _ rule: @escaping (AlarmRules, inout AlarmRecord) -> [AlarmEffect]
    ) async throws {
        try await inOrder {
            guard let index = self.records.firstIndex(where: { $0.plan.id == id }) else { return }
            let effects = rule(self.rules, &self.records[index])
            self.store.save(self.records)
            try await self.run(effects)
        }
    }

    /// Runs one piece of work at a time. Scheduling is asynchronous, so a button
    /// press could otherwise land in the middle of a sync.
    private func inOrder<T>(_ work: @escaping @MainActor () async throws -> T) async throws -> T {
        let previous = lastWork
        let task = Task { @MainActor in
            await previous?.value
            defer {
                store.save(records)
                publishSession()
            }
            return try await work()
        }
        lastWork = Task { _ = try? await task.value }
        return try await task.value
    }

    /// Stops at the first failure: if the next ring could not be set, the
    /// current one must not be silenced.
    private func run(_ effects: [AlarmEffect]) async throws {
        for effect in effects {
            switch effect {
            case .scheduleMain(let id, let plan, let button):
                let time = Alarm.Schedule.Relative.Time(hour: plan.hour, minute: plan.minute)
                let days = plan.repeatDays.compactMap { Self.weekdays.indices.contains($0) ? Self.weekdays[$0] : nil }
                let schedule = Alarm.Schedule.Relative(time: time, repeats: days.isEmpty ? .never : .weekly(days))
                try await self.schedule(id, .relative(schedule), plan, ring: .main, button)
            case .scheduleFollowUp(let followUp, let plan, let button):
                try await self.schedule(followUp.id, .fixed(followUp.at), plan, ring: .followUp, button)
            case .silence(let id):
                if isRinging(id) { try manager.stop(id: id) }
            case .cancel(let id):
                // Throws when iOS has already removed the alarm, which is fine
                try? manager.cancel(id: id)
            }
        }
    }

    private static let weekdays: [Locale.Weekday] = [
        .sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday,
    ]

    private func schedule(
        _ id: UUID, _ schedule: Alarm.Schedule, _ plan: AlarmPlan, ring: Ring, _ button: SecondButton
    ) async throws {
        let stop: any LiveActivityIntent = plan.hasChallenge
            ? StartChallengeIntent(alarmId: plan.id, ring: ring)
            : StopAlarmIntent(alarmId: plan.id, ring: ring)

        var secondButton: AlarmButton?
        var secondIntent: (any LiveActivityIntent)?
        switch button {
        case .snooze:
            secondButton = AlarmButton(text: "Snooze", textColor: .white, systemImageName: "moon.zzz")
            secondIntent = SnoozeAlarmIntent(alarmId: plan.id, ring: ring)
        case .startChallenge:
            secondButton = AlarmButton(
                text: "Start challenge", textColor: .white, systemImageName: "figure.walk")
            secondIntent = stop
        case .none:
            break
        }

        let alert = AlarmPresentation.Alert(
            title: "\(plan.label)", secondaryButton: secondButton,
            secondaryButtonBehavior: secondButton == nil ? nil : .custom)
        let attributes = AlarmAttributes(
            presentation: AlarmPresentation(alert: alert),
            metadata: AlarmDetails(alarmId: plan.id, ring: ring), tintColor: .indigo)

        _ = try await manager.schedule(
            id: id,
            configuration: .alarm(
                schedule: schedule, attributes: attributes, stopIntent: stop, secondaryIntent: secondIntent,
                sound: Bundle.main.url(forResource: plan.sound, withExtension: nil) == nil
                    ? .default : .named(plan.sound)))
    }

    // MARK: - Leaving and returning

    /// Applies a rule to every alarm in a challenge when the app comes or goes,
    /// holding off suspension until iOS has the new alarm.
    private func observe(
        _ name: Notification.Name,
        _ rule: @escaping @MainActor (AlarmEngine, inout AlarmRecord) -> [AlarmEffect]
    ) {
        NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                for record in self.records where record.phase == .challenge {
                    let assertion = UIApplication.shared.beginBackgroundTask()
                    Task {
                        try? await self.update(record.plan.id) { _, record in rule(self, &record) }
                        UIApplication.shared.endBackgroundTask(assertion)
                    }
                }
                self.publishSession()
            }
        }
    }

    private func leaveApp(_ record: inout AlarmRecord) -> [AlarmEffect] {
        rules.leaveApp(&record)
    }
}
