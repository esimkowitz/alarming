import { ConfigPlugin, createRunOncePlugin } from 'expo/config-plugins';
import { withAlarmIOS } from './withAlarmIOS';
import { withAlarmAndroid } from './withAlarmAndroid';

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

  /**
   * Old file names to bundle another sound under. An alarm that is already set keeps asking
   * for its file by name until the app is opened, so a removed sound needs a stand-in.
   * @example { "old.wav": "./assets/sounds/argon.wav" }
   */
  soundAliases?: Record<string, string>;
}

const withExpoAlarm: ConfigPlugin<ExpoAlarmPluginProps | void> = (config, props = {}) => {
  const pluginProps = props ?? {};

  config = withAlarmIOS(config, pluginProps);
  config = withAlarmAndroid(config, pluginProps);

  return config;
};

const pkg = {
  name: 'expo-alarm',
  version: '0.1.0',
};

export default createRunOncePlugin(withExpoAlarm, pkg.name, pkg.version);
