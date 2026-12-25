/// Lets the app, where the list of phrases is, hear that the alarms Siri can name have changed.
/// The config plugin calls `register` when the app starts.
public enum AlarmShortcutsHook {
    static var alarmsChanged: () -> Void = {}

    public static func register(_ update: @escaping () -> Void) {
        alarmsChanged = update
        update()
    }
}
