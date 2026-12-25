import AppIntents
internal import ExpoAlarm

// Copied into the app by the expo-alarm config plugin: iOS only reads the list of shortcuts from the
// app itself, not from a library. Every phrase needs the app's name. A phrase that has shipped may
// be in someone's habits, so add new ones rather than changing them.
struct AlarmShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: CreateAlarmIntent(),
            phrases: [
                "Create an alarm in \(.applicationName)",
                "Set an alarm in \(.applicationName)",
            ],
            shortTitle: "Create Alarm", systemImageName: "plus.circle")
        AppShortcut(
            intent: TurnOnAlarmIntent(),
            phrases: [
                "Turn on \(\.$alarm) in \(.applicationName)",
                "Turn on an alarm in \(.applicationName)",
            ],
            shortTitle: "Turn On Alarm", systemImageName: "bell")
        AppShortcut(
            intent: TurnOffAlarmIntent(),
            phrases: [
                "Turn off \(\.$alarm) in \(.applicationName)",
                "Turn off an alarm in \(.applicationName)",
            ],
            shortTitle: "Turn Off Alarm", systemImageName: "bell.slash")
        AppShortcut(
            intent: NextAlarmIntent(),
            phrases: [
                "When is my next alarm in \(.applicationName)",
                "Next \(.applicationName) alarm",
            ],
            shortTitle: "Next Alarm", systemImageName: "alarm")
    }
}
