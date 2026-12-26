import AppIntents

// What Siri and Shortcuts can do. They run in the app, which iOS starts in the background if needed.
// The list of phrases is in AppTarget/AlarmShortcuts.swift, because iOS only reads one that is
// compiled into the app itself.
//
// The names of these types are saved in people's shortcuts, so never rename one.

/// What Siri says when it cannot do what was asked.
enum SiriError: Error, CustomLocalizedStringResourceConvertible {
    case notAllowed, notOpened, gone, cannotRepeat
    case refused(SwitchRefusal)
    case cannotAnswer(AnswerRefusal)

    var localizedStringResource: LocalizedStringResource {
        switch self {
        case .notAllowed: "Alarms aren’t allowed. Open the app to allow them."
        case .notOpened: "Open the app once first."
        case .cannotRepeat: "An alarm can only repeat on days of the week."
        case .gone: "That alarm no longer exists."
        case .refused(.ringing): "That alarm is ringing, so it can’t be changed."
        case .refused(.snoozed): "That alarm is snoozed. Finish it in the app first."
        case .refused(.challenge): "That alarm is waiting for its challenge. Finish it in the app first."
        case .refused(.wakeCheck): "That alarm still has to check that you’re up."
        case .cannotAnswer(.notRinging): "That alarm isn’t ringing."
        case .cannotAnswer(.cannotSnooze): "That alarm has no snooze left."
        }
    }
}

@MainActor
private func switchAlarm(_ alarm: AlarmEntity, on: Bool) async throws {
    if on, AlarmEngine.shared.authorization != .authorized { throw SiriError.notAllowed }
    switch try await AlarmEngine.shared.switchAlarm(alarm.id, on: on) {
    case .done: return
    case .unknown: throw SiriError.gone
    case .refused(let refusal): throw SiriError.refused(refusal)
    }
}

public struct TurnOnAlarmIntent: AppIntent {
    public static let title: LocalizedStringResource = "Turn On Alarm"
    public static let description = IntentDescription("Turns one of your alarms on.")
    public static var parameterSummary: some ParameterSummary { Summary("Turn on \(\.$alarm)") }

    @Parameter(title: "Alarm") public var alarm: AlarmEntity

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        try await switchAlarm(alarm, on: true)
        return .result(dialog: "\(alarm.name) is on.")
    }
}

public struct TurnOffAlarmIntent: AppIntent {
    public static let title: LocalizedStringResource = "Turn Off Alarm"
    public static let description = IntentDescription("Turns one of your alarms off.")
    /// Someone else must not be able to switch off a morning from a locked phone.
    public static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication
    public static var parameterSummary: some ParameterSummary { Summary("Turn off \(\.$alarm)") }

    @Parameter(title: "Alarm") public var alarm: AlarmEntity

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        try await switchAlarm(alarm, on: false)
        return .result(dialog: "\(alarm.name) is off.")
    }
}

/// The days an alarm repeats on. The numbers are saved in people's shortcuts.
public enum AlarmWeekday: Int, AppEnum {
    case sunday = 0
    case monday, tuesday, wednesday, thursday, friday, saturday

    public static let typeDisplayRepresentation: TypeDisplayRepresentation = "Day"
    public static let caseDisplayRepresentations: [AlarmWeekday: DisplayRepresentation] = [
        .sunday: "Sunday", .monday: "Monday", .tuesday: "Tuesday", .wednesday: "Wednesday",
        .thursday: "Thursday", .friday: "Friday", .saturday: "Saturday",
    ]
}

public struct CreateAlarmIntent: AppIntent {
    public static let title: LocalizedStringResource = "Create Alarm"
    public static let description = IntentDescription("Sets a new alarm, without a challenge.")
    public static var parameterSummary: some ParameterSummary {
        Summary("Create an alarm at \(\.$time)") {
            \.$days
            \.$name
        }
    }

    @Parameter(title: "Time", kind: .time, requestValueDialog: "For what time?") public var time: Date
    @Parameter(title: "Repeat On") public var days: [AlarmWeekday]?
    @Parameter(title: "Name") public var name: String?

    public init() {}

    @MainActor
    public func perform() async throws -> some IntentResult & ProvidesDialog {
        guard AlarmEngine.shared.authorization == .authorized else { throw SiriError.notAllowed }
        let at = Calendar.current.dateComponents([.hour, .minute], from: time)
        let entry = try await AlarmEngine.shared.create(
            hour: at.hour ?? 0, minute: at.minute ?? 0, repeatDays: (days ?? []).map(\.rawValue), name: name)
        guard entry != nil else { throw SiriError.notOpened }
        return .result(dialog: "Alarm set for \(time.formatted(date: .omitted, time: .shortened)).")
    }
}

public struct NextAlarmIntent: AppIntent {
    public static let title: LocalizedStringResource = "Next Alarm"
    public static let description = IntentDescription("Says when your next alarm rings.")

    public init() {}

    public func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let next = AlarmStore().snapshot.moved(to: .current).nextRing(after: .now) else {
            return .result(dialog: "No alarms are set.")
        }
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        formatter.doesRelativeDateFormatting = true
        return .result(dialog: "Your next alarm, \(next.title), rings \(formatter.string(from: next.at)).")
    }
}
