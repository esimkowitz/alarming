import WidgetKit
import SwiftUI
import AlarmKit

/// Live Activity widget for displaying alarm countdown and alerting states
/// on the Lock Screen and Dynamic Island.
struct AlarmingLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: AlarmAttributes<AlarmingMetadata>.self) { context in
            // Lock Screen / StandBy UI
            AlarmLockScreenView(state: context.state, metadata: context.attributes.metadata)
                .padding()
                .activityBackgroundTint(.blue.opacity(0.2))
        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded view
                DynamicIslandExpandedRegion(.leading) {
                    Image(systemName: "alarm.fill")
                        .foregroundStyle(.blue)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    AlarmCountdownText(state: context.state)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if let metadata = context.attributes.metadata,
                       let label = metadata.label {
                        Text(label)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            } compactLeading: {
                Image(systemName: "alarm.fill")
                    .foregroundStyle(.blue)
            } compactTrailing: {
                AlarmCountdownText(state: context.state)
                    .font(.caption2)
            } minimal: {
                Image(systemName: "alarm.fill")
                    .foregroundStyle(.blue)
            }
        }
    }
}

// MARK: - Lock Screen View

struct AlarmLockScreenView: View {
    let state: AlarmPresentationState
    let metadata: AlarmingMetadata?

    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: alarmIcon)
                .font(.title)
                .foregroundStyle(.blue)

            VStack(alignment: .leading, spacing: 4) {
                if let label = metadata?.label {
                    Text(label)
                        .font(.headline)
                }
                AlarmCountdownText(state: state)
                    .font(.title2.monospacedDigit())
            }

            Spacer()
        }
    }

    private var alarmIcon: String {
        switch state.mode {
        case .alert:
            return "alarm.waves.left.and.right.fill"
        default:
            return "alarm.fill"
        }
    }
}

// MARK: - Countdown Text

struct AlarmCountdownText: View {
    let state: AlarmPresentationState

    var body: some View {
        switch state.mode {
        case .countdown(let countdown):
            Text(timerInterval: Date.now ... countdown.fireDate)
                .monospacedDigit()
        case .alert:
            Text("Now!")
                .foregroundStyle(.red)
                .fontWeight(.bold)
        case .paused:
            Text("Paused")
                .foregroundStyle(.orange)
        @unknown default:
            EmptyView()
        }
    }
}

