import * as path from 'path';
import type { ExpoAlarmPluginProps } from './withExpoAlarm';

/** Which file to bundle under which name, for both platforms. */
export function bundledSounds({ sounds = [], soundAliases = {} }: ExpoAlarmPluginProps) {
  return [
    ...sounds.map((source) => ({ source, name: path.basename(source) })),
    ...Object.entries(soundAliases).map(([name, source]) => ({ source, name })),
  ];
}
