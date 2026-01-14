import ExpoModulesCore

/**
 * AppDelegate subscriber that initializes AlarmScheduler early in the app lifecycle.
 *
 * This ensures the alarm observation loop starts as soon as the app launches,
 * rather than waiting for the JS runtime to initialize the ExpoAlarmModule.
 * This is critical for playing audio when an alarm fires while the app is in background.
 */
public class ExpoAlarmAppDelegateSubscriber: ExpoAppDelegateSubscriber {

    public func applicationDidFinishLaunching(_ application: UIApplication) {
        print("[ExpoAlarmAppDelegateSubscriber] applicationDidFinishLaunching")
        // Force AlarmScheduler initialization by accessing the singleton
        // This starts the observation loop immediately
        Task { @MainActor in
            _ = AlarmScheduler.shared
            print("[ExpoAlarmAppDelegateSubscriber] AlarmScheduler initialized")
        }
    }

    public func applicationWillEnterForeground(_ application: UIApplication) {
        print("[ExpoAlarmAppDelegateSubscriber] applicationWillEnterForeground")
    }

    public func applicationDidBecomeActive(_ application: UIApplication) {
        print("[ExpoAlarmAppDelegateSubscriber] applicationDidBecomeActive")
    }

    public func applicationDidEnterBackground(_ application: UIApplication) {
        print("[ExpoAlarmAppDelegateSubscriber] applicationDidEnterBackground")
    }
}
