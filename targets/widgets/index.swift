import SwiftUI
import WidgetKit

@main
struct AlarmingWidgets: WidgetBundle {
  var body: some Widget {
    NextAlarmWidget()
    StreakWidget()
    CountdownActivity()
    AlarmControl()
  }
}
