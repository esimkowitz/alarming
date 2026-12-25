import SwiftUI
import WidgetKit

@main
struct AlarmingWidgets: WidgetBundle {
  var body: some Widget {
    NextAlarmWidget()
    NextAlarmCountdownWidget()
    StreakWidget()
    CountdownActivity()
    AlarmControl()
  }
}
