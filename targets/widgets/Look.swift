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

/// The clock of the app icon. In color, or in one color where the system tints everything, as on
/// the Lock Screen.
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
