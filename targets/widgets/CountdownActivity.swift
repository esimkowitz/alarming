import AlarmKit
import SwiftUI
import WidgetKit

/// The countdown to a ring: a snooze, a challenge that is not finished, or the wake-up check.
/// iOS also shows it in StandBy.
struct CountdownActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<AlarmDetails>.self) { context in
      HStack(spacing: 16) {
        Clock(size: 40)
        Text(title(context))
          .font(.words(17, .bold, relativeTo: .headline))
          .lineLimit(2)
        Spacer()
        TimeLeft(state: context.state)
          .font(.display(34, relativeTo: .largeTitle).monospacedDigit())
      }
      .padding()
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Clock(size: 40)
        }
        DynamicIslandExpandedRegion(.trailing) {
          TimeLeft(state: context.state)
            .font(.display(28).monospacedDigit())
        }
        DynamicIslandExpandedRegion(.bottom) {
          Text(title(context))
            .font(.words(17, .bold, relativeTo: .headline))
        }
      } compactLeading: {
        Clock(size: 22)
      } compactTrailing: {
        TimeLeft(state: context.state)
          .font(.words(15, .bold, relativeTo: .subheadline).monospacedDigit())
          .frame(maxWidth: 56)
      } minimal: {
        Clock(size: 22)
      }
    }
  }

  private func title(_ context: ActivityViewContext<AlarmAttributes<AlarmDetails>>)
    -> LocalizedStringResource
  {
    context.attributes.presentation.countdown?.title ?? context.attributes.presentation.alert.title
  }
}

private struct TimeLeft: View {
  let state: AlarmPresentationState

  var body: some View {
    if case .countdown(let countdown) = state.mode {
      Text(timerInterval: Date.now...max(Date.now, countdown.fireDate), countsDown: true)
        .multilineTextAlignment(.trailing)
    }
  }
}
