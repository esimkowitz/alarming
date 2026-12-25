import type { ExpoAlarmPluginProps } from './withExpoAlarm';
/** Which file to bundle under which name, for both platforms. */
export declare function bundledSounds({ sounds, soundAliases }: ExpoAlarmPluginProps): {
    source: string;
    name: string;
}[];
