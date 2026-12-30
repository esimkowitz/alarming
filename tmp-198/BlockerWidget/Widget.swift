import SwiftUI
import WidgetKit

@main
struct BlockerWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: BlockerAttributes.self) { context in
            HStack { Text(context.attributes.name); Spacer(); Text(timerInterval: .now...context.state.end) }.padding()
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) { Text(context.attributes.name) }
            } compactLeading: {
                Image(systemName: "snowflake")
            } compactTrailing: {
                Text(timerInterval: .now...context.state.end).frame(maxWidth: 50)
            } minimal: { Image(systemName: "snowflake") }
        }
    }
}
