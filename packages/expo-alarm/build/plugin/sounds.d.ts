import type { ExpoAlarmPluginProps } from './withExpoAlarm';
/** Which file to bundle under which name, for both platforms. */
export declare function bundledSounds({ sounds, soundAliases }: ExpoAlarmPluginProps): {
    source: string;
    name: string;
}[];
/** The bundled sounds whose file exists, each with its absolute path. */
export declare function existingSounds(props: ExpoAlarmPluginProps, projectRoot: string): {
    source: string;
    name: string;
}[];
