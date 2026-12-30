import AppIntents
import SwiftUI
import WidgetKit

/// An alarm to choose for the control.
struct AlarmEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Alarm"
  static let defaultQuery = AlarmQuery()

  var id: String
  var title: String
  var time: String

  init(_ alarm: WidgetSnapshot.Alarm) {
    id = alarm.id
    title = alarm.title
    let date =
      Calendar.current.date(from: DateComponents(hour: alarm.hour, minute: alarm.minute)) ?? .now
    time = date.formatted(date: .omitted, time: .shortened)
  }

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(title)", subtitle: "\(time)")
  }
}

struct AlarmQuery: EntityQuery {
  func entities(for identifiers: [String]) async throws -> [AlarmEntity] {
    try await suggestedEntities().filter { identifiers.contains($0.id) }
  }

  func suggestedEntities() async throws -> [AlarmEntity] {
    WidgetSnapshot.current.alarms
      .sorted { ($0.hour, $0.minute) < ($1.hour, $1.minute) }
      .map(AlarmEntity.init)
  }
}

struct ChooseAlarmIntent: ControlConfigurationIntent {
  static let title: LocalizedStringResource = "Choose Alarm"
  static let isDiscoverable = false

  @Parameter(title: "Alarm") var alarm: AlarmEntity?
}

struct AlarmControlProvider: AppIntentControlValueProvider {
  struct Value {
    var alarm: WidgetSnapshot.Alarm?
  }

  func previewValue(configuration: ChooseAlarmIntent) -> Value {
    Value(alarm: chosen(configuration))
  }

  func currentValue(configuration: ChooseAlarmIntent) async throws -> Value {
    Value(alarm: chosen(configuration))
  }

  private func chosen(_ configuration: ChooseAlarmIntent) -> WidgetSnapshot.Alarm? {
    WidgetSnapshot.current.alarms.first { $0.id == configuration.alarm?.id }
  }
}

struct AlarmControl: ControlWidget {
  var body: some ControlWidgetConfiguration {
    AppIntentControlConfiguration(kind: "AlarmSwitch", provider: AlarmControlProvider()) { value in
      ControlWidgetToggle(
        value.alarm?.title ?? "Alarm", isOn: value.alarm?.isOn ?? false,
        action: SwitchAlarmIntent(alarmId: value.alarm?.id ?? "")
      ) { isOn in
        // The bell of the app's own switch: it stands up when on, and lies on its side when off
        Label(
          value.alarm == nil ? "Choose an alarm" : isOn ? "On" : "Off",
          image: isOn ? "bellOnSymbol" : "bellOffSymbol")
      }
      // The red of the app, for when it is on
      .tint(Color(red: 0.659, green: 0.118, blue: 0.235))
    }
    .displayName("Alarm switch")
    .description("Switch one of your alarms on or off.")
    .promptsForUserConfiguration()
  }
}
