import { ConfigPlugin } from 'expo/config-plugins';
import { ExpoAlarmPluginProps } from './withExpoAlarm';
/** The library's own `AndroidManifest.xml` has the rest: permissions, receiver, service and activity. */
export declare const withAlarmAndroid: ConfigPlugin<ExpoAlarmPluginProps>;
