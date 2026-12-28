import AlarmKit
import AppIntents
import SwiftUI
import WidgetKit

/// The countdown to a ring: a snooze, a challenge that is not finished, or the wake-up check.
/// iOS also shows it in StandBy.
struct CountdownActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<AlarmDetails>.self) { context in
      if !context.state.isUnseen {
        HStack(spacing: 16) {
          Clock(size: 40)
          Text(title(context))
            .font(.words(17, .bold, relativeTo: .headline))
            .lineLimit(2)
          Spacer()
          TimeLeft(state: context.state)
            .font(.display(34, relativeTo: .largeTitle).monospacedDigit())
          DismissButton(details: context.attributes.metadata)
        }
        .padding()
      }
    } dynamicIsland: { context in
      DynamicIsland {
        // One row below the camera: its sides are too narrow for the time and a button
        DynamicIslandExpandedRegion(.bottom) {
          HStack(spacing: 12) {
            Clock(size: 40)
            Text(title(context))
              .font(.words(17, .bold, relativeTo: .headline))
              .lineLimit(2)
            Spacer(minLength: 0)
            // A timer takes all the width it is offered
            TimeLeft(state: context.state)
              .font(.display(28).monospacedDigit())
              .lineLimit(1)
              .minimumScaleFactor(0.6)
              .frame(maxWidth: 90)
            DismissButton(details: context.attributes.metadata)
          }
        }
      } compactLeading: {
        if !context.state.isUnseen { Clock(size: 22) }
      } compactTrailing: {
        TimeLeft(state: context.state)
          .font(.words(15, .bold, relativeTo: .subheadline).monospacedDigit())
          .frame(maxWidth: 56)
      } minimal: {
        if !context.state.isUnseen { Clock(size: 22) }
      }
    }
  }

  private func title(_ context: ActivityViewContext<AlarmAttributes<AlarmDetails>>)
    -> LocalizedStringResource
  {
    context.attributes.presentation.countdown?.title ?? context.attributes.presentation.alert.title
  }
}

extension AlarmPresentationState {
  /// The app never pauses an alarm. `StuckActivity` uses it for a Live Activity that nobody should see.
  fileprivate var isUnseen: Bool {
    if case .paused = mode { true } else { false }
  }
}

private struct DismissButton: View {
  let details: AlarmDetails?

  var body: some View {
    if let details, details.canDismiss == true {
      Button(intent: DismissEarlyIntent(alarmId: details.alarmId)) {
        Image(systemName: "xmark")
          .font(.headline)
      }
      .buttonStyle(.bordered)
      .buttonBorderShape(.circle)
      .accessibilityLabel("Dismiss")
    }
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
