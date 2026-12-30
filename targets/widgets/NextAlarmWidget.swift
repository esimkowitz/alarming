import SwiftUI
import WidgetKit

struct NextAlarmEntry: TimelineEntry {
  var date: Date
  var ring: WidgetSnapshot.Ring?
}

struct NextAlarmProvider: TimelineProvider {
  func placeholder(in context: Context) -> NextAlarmEntry {
    NextAlarmEntry(date: .now, ring: .init(title: "Alarm", at: .now + 8 * 3600))
  }

  func getSnapshot(in context: Context, completion: @escaping (NextAlarmEntry) -> Void) {
    let ring = WidgetSnapshot.current.nextRing(after: .now)
    completion(
      context.isPreview && ring == nil ? placeholder(in: context) : .init(date: .now, ring: ring))
  }

  /// The app asks for a new timeline whenever an alarm changes.
  func getTimeline(in context: Context, completion: @escaping (Timeline<NextAlarmEntry>) -> Void) {
    let snapshot = WidgetSnapshot.current
    let entries = snapshot.dates(from: .now, in: .current).map {
      NextAlarmEntry(date: $0, ring: snapshot.nextRing(after: $0))
    }
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

struct NextAlarmWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "NextAlarm", provider: NextAlarmProvider()) { entry in
      NextAlarmView(entry: entry)
        .containerBackground(Color("$widgetBackground"), for: .widget)
    }
    .configurationDisplayName("Next alarm")
    .description("When you get up next.")
    .supportedFamilies([.systemSmall, .accessoryRectangular, .accessoryInline])
  }
}

/// The line above the clock that counts down, beside the one that says when.
struct NextAlarmCountdownWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "NextAlarmCountdown", provider: NextAlarmProvider()) { entry in
      NextAlarmCountdownView(entry: entry)
        .containerBackground(Color("$widgetBackground"), for: .widget)
    }
    .configurationDisplayName("Next alarm in")
    .description("How long until you get up.")
    .supportedFamilies([.accessoryInline])
  }
}

private struct NextAlarmCountdownView: View {
  @Environment(\.isLuminanceReduced) private var isDimmed
  let entry: NextAlarmEntry

  var body: some View {
    if let ring = entry.ring {
      // The line shares its room with nothing else, but long weekday names or large text can
      // still leave too little
      ViewThatFits {
        if isDimmed {
          // iOS shows dashes for a countdown on a dimmed screen
          label(Text("Next alarm \(time(ring))"))
          label(Text(time(ring)))
        } else {
          label(Text("Next alarm in \(wait(until: ring.at))"))
          label(Text("In \(wait(until: ring.at))"))
        }
      }
    } else {
      label(Text("No alarm"))
    }
  }

  /// With the weekday when it is a day or more away.
  private func time(_ ring: WidgetSnapshot.Ring) -> String {
    ring.at.timeIntervalSince(entry.date) < 86_400
      ? ring.at.formatted(date: .omitted, time: .shortened)
      : ring.at.formatted(.dateTime.weekday(.abbreviated).hour().minute())
  }

  private func label(_ text: Text) -> some View {
    Label {
      text
    } icon: {
      Image.bell(isOn: entry.ring != nil)
    }
  }

  /// iOS keeps this counting down between the entries of the timeline.
  private func wait(until date: Date) -> Text {
    Text(
      TimeDataSource<Date>.dateRange(endingAt: date),
      format: .components(style: .narrow, fields: [.day, .hour, .minute]))
  }
}

private struct NextAlarmView: View {
  @Environment(\.widgetFamily) private var family
  let entry: NextAlarmEntry

  var body: some View {
    switch family {
    case .accessoryInline:
      Label {
        if let ring = entry.ring { Text("\(time(ring)) \(ring.title)") } else { Text("No alarm") }
      } icon: {
        Image.bell(isOn: entry.ring != nil)
      }
    case .accessoryRectangular:
      VStack(alignment: .leading) {
        if let ring = entry.ring {
          HStack(spacing: 4) {
            Image.bell(isOn: true)
            Text(day(ring))
          }
          .font(.words(12, .semibold, relativeTo: .caption))
          Text(time(ring)).font(.display(22, relativeTo: .title2))
          Text(ring.title).font(.words(12, relativeTo: .caption)).lineLimit(1)
        } else {
          HStack(spacing: 6) {
            Image.bell(isOn: false)
            Text("No alarm")
          }
          .font(.words(17, .bold, relativeTo: .headline))
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    default:
      VStack(alignment: .leading, spacing: 2) {
        Clock(size: 44)
        Spacer(minLength: 4)
        if let ring = entry.ring {
          Text(day(ring)).font(.words(12, .semibold, relativeTo: .caption))
          Text(time(ring))
            .font(.display(28))
            .minimumScaleFactor(0.6)
            .lineLimit(1)
          Text(ring.title).font(.words(15, relativeTo: .subheadline)).lineLimit(1)
        } else {
          Text("No alarm")
            .font(.display(22, relativeTo: .title2))
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
  }

  private func time(_ ring: WidgetSnapshot.Ring) -> String {
    ring.at.formatted(date: .omitted, time: .shortened)
  }

  /// Counted from the day the entry is shown, which may be later than when it was made.
  private func day(_ ring: WidgetSnapshot.Ring) -> String {
    let calendar = Calendar.current
    let days =
      calendar.dateComponents(
        [.day], from: calendar.startOfDay(for: entry.date), to: calendar.startOfDay(for: ring.at)
      ).day ?? 0
    switch days {
    case 0: return "Today"
    case 1: return "Tomorrow"
    default: return ring.at.formatted(.dateTime.weekday(.wide))
    }
  }
}
