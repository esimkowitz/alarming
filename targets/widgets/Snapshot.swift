import Foundation

extension WidgetSnapshot {
  /// What the app last wrote. The group is named after the app, whose ID this extension's starts
  /// with, so that the dev app and the real one each read their own.
  static var current: WidgetSnapshot {
    let app = Bundle.main.bundleIdentifier?.replacingOccurrences(of: ".widgets", with: "") ?? ""
    return load(from: UserDefaults(suiteName: "group.\(app)"))
  }

  /// When a widget has to draw again: now, and as each alarm rings.
  var dates: [Date] {
    [.now] + rings.map(\.at).filter { $0 > .now }.prefix(20)
  }

  func next(after date: Date) -> Ring? {
    rings.first { $0.at > date }
  }
}
