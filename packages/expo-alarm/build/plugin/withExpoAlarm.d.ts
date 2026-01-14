import { ConfigPlugin } from 'expo/config-plugins';
export interface ExpoAlarmPluginProps {
    /**
     * iOS: Description shown when requesting alarm permission.
     * @default "This app uses alarms to wake you up at your scheduled times."
     */
    iosAlarmUsageDescription?: string;
    /**
     * iOS: App Group identifier for sharing data with system alarm UI.
     * Required for AlarmKit to work properly.
     * @example "group.com.yourapp.alarms"
     */
    iosAppGroupIdentifier?: string;
    /**
     * Sound files to copy to the iOS app bundle for AlarmKit.
     * These will be available via .named("filename.wav") in AlarmKit.
     * @example ["./assets/sounds/alarm.wav", "./assets/sounds/bell.wav"]
     */
    sounds?: string[];
}
declare const _default: ConfigPlugin<void | ExpoAlarmPluginProps>;
export default _default;
