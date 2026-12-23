import {
  ConfigPlugin,
  withAndroidManifest,
  withDangerousMod,
  AndroidConfig,
} from 'expo/config-plugins';
import * as fs from 'fs';
import * as path from 'path';
import { ExpoAlarmPluginProps } from './withExpoAlarm';

export const withAlarmAndroid: ConfigPlugin<ExpoAlarmPluginProps> = (config, props) => {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);

    // Some foldables have another density on each screen. Without this, Android starts every screen
    // of the app again when it is folded, and an alarm that is being edited is lost.
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
    const changes = mainActivity.$['android:configChanges']?.split('|') ?? [];
    if (!changes.includes('density')) {
      mainActivity.$['android:configChanges'] = [...changes, 'density'].join('|') as any;
    }

    // Add required permissions
    const permissions = [
      'android.permission.USE_EXACT_ALARM',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
      'android.permission.WAKE_LOCK',
      'android.permission.VIBRATE',
      'android.permission.USE_FULL_SCREEN_INTENT',
    ];

    if (!manifest.manifest['uses-permission']) {
      manifest.manifest['uses-permission'] = [];
    }

    permissions.forEach((permission) => {
      const exists = manifest.manifest['uses-permission']!.some(
        (p: any) => p.$?.['android:name'] === permission
      );

      if (!exists) {
        manifest.manifest['uses-permission']!.push({
          $: { 'android:name': permission },
        });
      }
    });

    // Add BroadcastReceiver
    if (!mainApplication.receiver) {
      mainApplication.receiver = [];
    }

    const receiverExists = mainApplication.receiver.some(
      (r: any) => r.$?.['android:name'] === 'expo.modules.alarm.AlarmReceiver'
    );

    if (!receiverExists) {
      mainApplication.receiver.push({
        $: {
          'android:name': 'expo.modules.alarm.AlarmReceiver',
          'android:enabled': 'true',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'expo.modules.alarm.ALARM_FIRED' } }],
          },
          {
            action: [{ $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } }],
          },
          {
            action: [
              {
                $: {
                  'android:name':
                    'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED',
                },
              },
            ],
          },
        ],
      } as any);
    }

    // Add Foreground Service
    if (!mainApplication.service) {
      mainApplication.service = [];
    }

    const serviceExists = mainApplication.service.some(
      (s: any) => s.$?.['android:name'] === 'expo.modules.alarm.AlarmService'
    );

    if (!serviceExists) {
      mainApplication.service.push({
        $: {
          'android:name': 'expo.modules.alarm.AlarmService',
          'android:foregroundServiceType': 'mediaPlayback',
          'android:exported': 'false',
        },
      });
    }

    // Add AlarmActivity for showing over lock screen
    if (!mainApplication.activity) {
      mainApplication.activity = [];
    }

    const activityExists = mainApplication.activity.some(
      (a: any) => a.$?.['android:name'] === 'expo.modules.alarm.AlarmActivity'
    );

    if (!activityExists) {
      mainApplication.activity.push({
        $: {
          'android:name': 'expo.modules.alarm.AlarmActivity',
          'android:exported': 'false',
          'android:showWhenLocked': 'true',
          'android:turnScreenOn': 'true',
          'android:excludeFromRecents': 'true',
          'android:taskAffinity': '',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
        },
      });
    }

    return config;
  });

  // Copy sound files to Android res/raw directory
  config = withDangerousMod(config, [
    'android',
    (config) => {
      if (props?.sounds && props.sounds.length > 0) {
        const projectRoot = config.modRequest.projectRoot;
        const androidResRaw = path.join(
          config.modRequest.platformProjectRoot,
          'app/src/main/res/raw'
        );

        // Create res/raw directory if it doesn't exist
        if (!fs.existsSync(androidResRaw)) {
          fs.mkdirSync(androidResRaw, { recursive: true });
        }

        // Copy each sound file
        for (const soundPath of props.sounds) {
          const absoluteSoundPath = path.resolve(projectRoot, soundPath);

          if (fs.existsSync(absoluteSoundPath)) {
            // Android res/raw requires lowercase with underscores, no hyphens
            const fileName = path.basename(absoluteSoundPath).toLowerCase().replace(/-/g, '_');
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
