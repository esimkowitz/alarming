import {
  ConfigPlugin,
  withAndroidManifest,
  withDangerousMod,
  AndroidConfig,
} from 'expo/config-plugins';
import * as fs from 'fs';
import * as path from 'path';
import { bundledSounds } from './sounds';
import { ExpoAlarmPluginProps } from './withExpoAlarm';

/** The library's own `AndroidManifest.xml` has the rest: permissions, receiver, service and activity. */
export const withAlarmAndroid: ConfigPlugin<ExpoAlarmPluginProps> = (config, props) => {
  config = withAndroidManifest(config, (config) => {
    // Some foldables have another density on each screen. Without this, Android starts every screen
    // of the app again when it is folded, and an alarm that is being edited is lost.
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    const changes = mainActivity.$['android:configChanges']?.split('|') ?? [];
    if (!changes.includes('density')) {
      mainActivity.$['android:configChanges'] = [...changes, 'density'].join('|') as any;
    }

    return config;
  });

  config = withDangerousMod(config, [
    'android',
    (config) => {
      const sounds = bundledSounds(props);
      if (sounds.length > 0) {
        const projectRoot = config.modRequest.projectRoot;
        const androidResRaw = path.join(
          config.modRequest.platformProjectRoot,
          'app/src/main/res/raw'
        );

        fs.mkdirSync(androidResRaw, { recursive: true });

        for (const { source, name } of sounds) {
          const absoluteSoundPath = path.resolve(projectRoot, source);

          if (fs.existsSync(absoluteSoundPath)) {
            // Resource names allow no capitals or hyphens. AlarmPlayer.soundUri does the same.
            const fileName = name.toLowerCase().replace(/-/g, '_');
            const destPath = path.join(androidResRaw, fileName);
            fs.copyFileSync(absoluteSoundPath, destPath);
          }
        }
      }

      return config;
    },
  ]);

  return config;
};
