import SwiftUI
import WidgetKit

struct StreakEntry: TimelineEntry {
  var date: Date
  var streak: Streak
}

struct StreakProvider: TimelineProvider {
  func placeholder(in context: Context) -> StreakEntry {
    StreakEntry(date: .now, streak: Streak(current: 7, longest: 12))
  }

  func getSnapshot(in context: Context, completion: @escaping (StreakEntry) -> Void) {
    completion(StreakEntry(date: .now, streak: WidgetSnapshot.current.streak))
  }

  /// Only an alarm changes a streak, and the app asks for a new timeline then.
  func getTimeline(in context: Context, completion: @escaping (Timeline<StreakEntry>) -> Void) {
    completion(
      Timeline(entries: [.init(date: .now, streak: WidgetSnapshot.current.streak)], policy: .never))
  }
}

struct StreakWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "Streak", provider: StreakProvider()) { entry in
      StreakView(streak: entry.streak)
        .containerBackground(Color("$widgetBackground"), for: .widget)
    }
    .configurationDisplayName("Streak")
    .description("Mornings in a row that you got up.")
    .supportedFamilies([.systemSmall, .accessoryCircular])
  }
}

private struct StreakView: View {
  @Environment(\.widgetFamily) private var family
  let streak: Streak

  var body: some View {
    switch family {
    case .accessoryCircular:
      ZStack {
        AccessoryWidgetBackground()
        VStack(spacing: 0) {
          Image.bell(isOn: true).font(.system(size: 15))
          Text("\(streak.current)").font(.display(20, relativeTo: .title2))
        }
      }
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("\(streak.current) mornings in a row")
    default:
      VStack(alignment: .leading, spacing: 2) {
        Clock(size: 36)
        Spacer(minLength: 4)
        Text("\(streak.current)")
          .font(.display(46, relativeTo: .largeTitle))
          .minimumScaleFactor(0.6)
          .lineLimit(1)
        Text(streak.current == 1 ? "morning in a row" : "mornings in a row")
          .font(.words(12, .semibold, relativeTo: .caption))
        Text("Longest \(streak.longest)").font(.words(12, relativeTo: .caption))
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
  }
}
