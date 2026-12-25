import AlarmKit
import SwiftUI
import WidgetKit

/// The countdown to a ring: a snooze, a challenge that is not finished, or the wake-up check.
/// iOS also shows it in StandBy.
struct CountdownActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<AlarmDetails>.self) { context in
      HStack(spacing: 16) {
        Image(systemName: "alarm")
          .font(.title)
          .foregroundStyle(context.attributes.tintColor)
        Text(title(context))
          .font(.headline)
          .lineLimit(2)
        Spacer()
        TimeLeft(state: context.state)
          .font(.largeTitle.monospacedDigit().weight(.semibold))
      }
      .padding()
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Image(systemName: "alarm")
            .font(.title)
            .foregroundStyle(context.attributes.tintColor)
        }
        DynamicIslandExpandedRegion(.trailing) {
          TimeLeft(state: context.state)
            .font(.title.monospacedDigit().weight(.semibold))
        }
        DynamicIslandExpandedRegion(.bottom) {
          Text(title(context))
            .font(.headline)
        }
      } compactLeading: {
        Image(systemName: "alarm")
          .foregroundStyle(context.attributes.tintColor)
      } compactTrailing: {
        TimeLeft(state: context.state)
          .monospacedDigit()
          .frame(maxWidth: 56)
      } minimal: {
        Image(systemName: "alarm")
          .foregroundStyle(context.attributes.tintColor)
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
