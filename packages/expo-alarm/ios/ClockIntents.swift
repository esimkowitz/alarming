// Apple's `clock` schema, which lets Siri take a request such as "create an alarm at 7:30 in
// Alarming". Without it, Siri sends such a request to Apple's Clock. Needs Xcode 27.
import AppIntents
import Foundation

extension Locale.Weekday {
    /// The week from Sunday, as an alarm's `repeatDays` count it.
    static let sundayFirst: [Locale.Weekday] = [
        .sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday,
    ]

    /// The days that an alarm repeats on.
    static func days(_ repeatDays: [Int]) -> [Locale.Weekday] {
        repeatDays.filter(sundayFirst.indices.contains).map { sundayFirst[$0] }
    }
}

@available(iOS 27.0, *)
@AppEnum(schema: .clock.alarmTriggerState)
public enum ClockAlarmState: String {
    case firing, snoozed, none

    public static let caseDisplayRepresentations: [Self: DisplayRepresentation] = [
        .firing: "Ringing", .snoozed: "Snoozed", .none: "Waiting",
    ]
}

/// An alarm in the shape the schema asks for. `AlarmEntity` is the one for our own actions.
@available(iOS 27.0, *)
@AppEntity(schema: .clock.alarm)
public struct ClockAlarmEntity {
    public static let defaultQuery = ClockAlarmQuery()

    public let id: String
    public var time: DateComponents
    public var isEnabled: Bool
    public var label: String?
    public var recurrenceDays: Calendar.RecurrenceRule?
    public var canSnooze: Bool
    public var triggerState: ClockAlarmState

    public var displayRepresentation: DisplayRepresentation {
        let at = Calendar.current.date(from: time) ?? .now
        return DisplayRepresentation(
            title: "\(label ?? AlarmPlan.unnamed)", subtitle: "\(at.formatted(date: .omitted, time: .shortened))")
    }

    @MainActor
    init(_ entry: BookEntry) {
        let plan = entry.plan
        id = plan.id
        time = DateComponents(hour: plan.hour, minute: plan.minute)
        isEnabled = entry.isOn
        label = entry.title
        if !plan.repeatDays.isEmpty {
            var rule = Calendar.RecurrenceRule(calendar: .current, frequency: .weekly)
            rule.weekdays = Locale.Weekday.days(plan.repeatDays).map { .every($0) }
            recurrenceDays = rule
        }
        canSnooze = plan.maxSnoozes > 0
        let now = AlarmEngine.shared.trigger(plan.id)
        triggerState = now.ringing ? .firing : now.snoozed ? .snoozed : .none
    }
}

@available(iOS 27.0, *)
public struct ClockAlarmQuery: EntityStringQuery {
    public init() {}

    @MainActor
    public func entities(for identifiers: [String]) async throws -> [ClockAlarmEntity] {
        AlarmEngine.shared.entries.filter { identifiers.contains($0.plan.id) }.map(ClockAlarmEntity.init)
    }

    @MainActor
    public func suggestedEntities() async throws -> [ClockAlarmEntity] {
        AlarmEngine.shared.entries.map(ClockAlarmEntity.init)
    }

    @MainActor
    public func entities(matching string: String) async throws -> [ClockAlarmEntity] {
        AlarmSearch.matching(string, in: AlarmEngine.shared.entries).map(ClockAlarmEntity.init)
    }
}

@available(iOS 27.0, *)
extension RepeatRule {
    init(_ rule: Calendar.RecurrenceRule) {
        let unit: Unit =
            switch rule.frequency {
            case .daily: .day
            case .weekly: .week
            default: .other
            }
        let days = rule.weekdays.compactMap { weekday -> Int? in
            guard case .every(let day) = weekday else { return nil }
            return Locale.Weekday.sundayFirst.firstIndex(of: day)
        }
        self.init(every: unit, interval: rule.interval, weekdays: days)
    }
}

@available(iOS 27.0, *)
@AppIntent(schema: .clock.createAlarm)
public struct ClockCreateAlarmIntent {
    /// Siri's alone: Shortcuts already has `CreateAlarmIntent`.
    public static let isAssistantOnly: Bool = true

    public var time: DateComponents
    public var label: String?
    public var recurrenceDays: Calendar.RecurrenceRule?
    public var canSnooze: Bool

    public init() {}

    @MainActor
    public func perform() async throws -> some ReturnsValue<ClockAlarmEntity> & ProvidesDialog {
        guard AlarmEngine.shared.authorization == .authorized else { throw SiriError.notAllowed }
        var days: [Int] = []
        if let recurrenceDays {
            guard let asked = RepeatRule(recurrenceDays).days else { throw SiriError.cannotRepeat }
            days = asked
        }
        guard let hour = time.hour else { throw $time.needsValueError("For what time?") }
        let entry = try await AlarmEngine.shared.create(
            hour: hour, minute: time.minute ?? 0, repeatDays: days, name: label, canSnooze: canSnooze)
        guard let entry else { throw SiriError.notOpened }
        let at = Calendar.current.date(from: DateComponents(hour: hour, minute: time.minute ?? 0)) ?? .now
        return .result(
            value: ClockAlarmEntity(entry),
            dialog: "Alarm set for \(at.formatted(date: .omitted, time: .shortened)).")
    }
}

@available(iOS 27.0, *)
@AppIntent(schema: .clock.updateAlarm)
public struct ClockUpdateAlarmIntent {
    public static let isAssistantOnly: Bool = true

    public var alarm: ClockAlarmEntity
    public var isEnabled: Bool?
    public var time: DateComponents?
    public var label: String?
    public var recurrenceDays: Calendar.RecurrenceRule?
    public var allowsSnooze: Bool?

    public init() {}

    @MainActor
    public func perform() async throws -> some ReturnsValue<ClockAlarmEntity> & ProvidesDialog {
        if isEnabled == true, AlarmEngine.shared.authorization != .authorized { throw SiriError.notAllowed }
        var change = AlarmChange(
            isOn: isEnabled, hour: time?.hour, minute: time?.hour == nil ? time?.minute : time?.minute ?? 0,
            name: label, canSnooze: allowsSnooze)
        if let recurrenceDays {
            guard let days = RepeatRule(recurrenceDays).days else { throw SiriError.cannotRepeat }
            change.repeatDays = days
        }
        switch try await AlarmEngine.shared.change(alarm.id, change) {
        case .unknown: throw SiriError.gone
        case .refused(let refusal): throw SiriError.refused(refusal)
        case .done(let entry):
            return .result(
                value: ClockAlarmEntity(entry),
                dialog: entry.isOn ? "\(entry.title) is updated." : "\(entry.title) is updated. It’s off.")
        }
    }
}

@available(iOS 27.0, *)
@AppIntent(schema: .clock.deleteAlarm)
public struct ClockDeleteAlarmIntent {
    public static let isAssistantOnly: Bool = true
    public static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    public var entities: [ClockAlarmEntity]

    public init() {}

    @MainActor
    public func perform() async throws -> some IntentResult & ProvidesDialog {
        if let refusal = try await AlarmEngine.shared.delete(entities.map(\.id)) {
            throw SiriError.refused(refusal)
        }
        return .result(dialog: "Deleted.")
    }
}

@available(iOS 27.0, *)
@AppIntent(schema: .clock.snoozeAlarm)
public struct ClockSnoozeAlarmIntent {
    public static let isAssistantOnly: Bool = true

    public var alarm: ClockAlarmEntity
    /// Not used: an alarm snoozes for its own length, as its button does.
    public var duration: Duration

    public init() {}

    @MainActor
    public func perform() async throws -> some ReturnsValue<ClockAlarmEntity> & ProvidesDialog {
        if let refusal = try await AlarmEngine.shared.snoozeFromOutside(alarm.id) {
            throw SiriError.cannotAnswer(refusal)
        }
        guard let entry = AlarmEngine.shared.entry(alarm.id) else { throw SiriError.gone }
        return .result(
            value: ClockAlarmEntity(entry), dialog: "Snoozed for \(entry.plan.snoozeMinutes) minutes.")
    }
}

@available(iOS 27.0, *)
@AppIntent(schema: .clock.dismissAlarm)
public struct ClockDismissAlarmIntent {
    public static let isAssistantOnly: Bool = true
    public static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]

    public var alarm: ClockAlarmEntity

    public init() {}

    @MainActor
    public func perform() async throws -> some ReturnsValue<ClockAlarmEntity> & ProvidesDialog {
        if let refusal = try await AlarmEngine.shared.dismissFromOutside(alarm.id) {
            throw SiriError.cannotAnswer(refusal)
        }
        guard let entry = AlarmEngine.shared.entry(alarm.id) else { throw SiriError.gone }
        let value = ClockAlarmEntity(entry)
        guard AlarmEngine.shared.needsAnswer(alarm.id) else {
            return .result(value: value, dialog: "Stopped.")
        }
        // The alarm is set to ring again, so not getting into the app is no way out
        try? await continueInForeground(alwaysConfirm: false)
        return .result(value: value, dialog: "Finish it in the app, or it rings again.")
    }
}
