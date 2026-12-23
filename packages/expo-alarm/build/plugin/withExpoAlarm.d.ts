import { ConfigPlugin } from 'expo/config-plugins';
export interface ExpoAlarmPluginProps {
    /**
     * iOS: Description shown when requesting alarm permission.
     * @default "This app uses alarms to wake you up at your scheduled times."
     */
    iosAlarmUsageDescription?: string;
    /**
     * iOS: App Group to save alarms in, so that a widget can read them too.
     * @example "group.com.yourapp.alarms"
     */
    iosAppGroupIdentifier?: string;
    /**
     * Sounds to bundle for alarms to ring with.
     * @example ["./assets/sounds/alarm.wav", "./assets/sounds/bell.wav"]
     */
    sounds?: string[];
}
declare const _default: ConfigPlugin<void | ExpoAlarmPluginProps>;
export default _default;
