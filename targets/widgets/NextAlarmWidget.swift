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
    let ring = WidgetSnapshot.current.next(after: .now)
    completion(
      context.isPreview && ring == nil ? placeholder(in: context) : .init(date: .now, ring: ring))
  }

  /// The app asks for a new timeline whenever an alarm changes.
  func getTimeline(in context: Context, completion: @escaping (Timeline<NextAlarmEntry>) -> Void) {
    let snapshot = WidgetSnapshot.current
    let entries = snapshot.dates.map { NextAlarmEntry(date: $0, ring: snapshot.next(after: $0)) }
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

private struct NextAlarmView: View {
  @Environment(\.widgetFamily) private var family
  let entry: NextAlarmEntry

  var body: some View {
    switch family {
    case .accessoryInline:
      Label {
        if let ring = entry.ring { Text("\(time(ring)) \(ring.title)") } else { Text("No alarm") }
      } icon: {
        Image(systemName: "alarm")
      }
    case .accessoryRectangular:
      VStack(alignment: .leading) {
        if let ring = entry.ring {
          Label(day(ring), systemImage: "alarm").font(.caption)
          Text(time(ring)).font(.title2.weight(.bold))
          Text(ring.title).font(.caption).lineLimit(1)
        } else {
          Label("No alarm", systemImage: "alarm").font(.headline)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    default:
      VStack(alignment: .leading, spacing: 2) {
        Image(systemName: "alarm")
          .font(.title3)
          .foregroundStyle(Color("$accent"))
        Spacer(minLength: 4)
        if let ring = entry.ring {
          Text(day(ring)).font(.caption.weight(.semibold))
          Text(time(ring))
            .font(.system(.title, design: .rounded, weight: .heavy))
            .minimumScaleFactor(0.6)
            .lineLimit(1)
          Text(ring.title).font(.subheadline).lineLimit(1)
        } else {
          Text("No alarm")
            .font(.system(.title2, design: .rounded, weight: .heavy))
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
