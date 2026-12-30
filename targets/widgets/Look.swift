import SwiftUI
import WidgetKit

/// The app's fonts, as in constants/Fonts.ts. Info.plist lists the files, which are links to the app's.
extension Font {
  /// Times and headlines
  static func display(_ size: CGFloat, relativeTo style: TextStyle = .title) -> Font {
    .custom("BagelFatOne-Regular", size: size, relativeTo: style)
  }

  static func words(
    _ size: CGFloat, _ weight: WordWeight = .regular, relativeTo style: TextStyle = .body
  ) -> Font {
    .custom("AtkinsonHyperlegibleNext-\(weight.rawValue)", size: size, relativeTo: style)
  }

  enum WordWeight: String {
    case regular = "Regular"
    case semibold = "SemiBold"
    case bold = "Bold"
  }
}

extension Image {
  /// The bell of the app's alarm switch, for the Lock Screen, where the clock is too small to make
  /// out. It stands up for an alarm that is set, and lies on its side where there is none.
  static func bell(isOn: Bool) -> Image {
    Image(decorative: isOn ? "bellOnSymbol" : "bellOffSymbol")
  }
}

/// The clock of the app icon, for the Home Screen. In color, or in one color where the Home Screen
/// is clear or tinted.
struct Clock: View {
  @Environment(\.widgetRenderingMode) private var renderingMode
  let size: CGFloat

  var body: some View {
    Image(renderingMode == .fullColor ? "clock" : "clockMono")
      .resizable()
      // Where the Home Screen is clear or tinted, iOS otherwise keeps only the outline of a
      // picture, which turns the clock into one white shape
      .widgetAccentedRenderingMode(.desaturated)
      .scaledToFit()
      .frame(width: size, height: size)
      .accessibilityHidden(true)
  }
}
