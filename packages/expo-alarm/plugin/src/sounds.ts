import * as fs from 'fs';
import * as path from 'path';
import type { ExpoAlarmPluginProps } from './withExpoAlarm';

/** Which file to bundle under which name, for both platforms. */
export function bundledSounds({ sounds = [], soundAliases = {} }: ExpoAlarmPluginProps) {
  return [
    ...sounds.map((source) => ({ source, name: path.basename(source) })),
    ...Object.entries(soundAliases).map(([name, source]) => ({ source, name })),
  ];
}

/** The bundled sounds whose file exists, each with its absolute path. */
export function existingSounds(props: ExpoAlarmPluginProps, projectRoot: string) {
  return bundledSounds(props)
    .map(({ source, name }) => ({ source: path.resolve(projectRoot, source), name }))
    .filter(({ source }) => fs.existsSync(source));
}
