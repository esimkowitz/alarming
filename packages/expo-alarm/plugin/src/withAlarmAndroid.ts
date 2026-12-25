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

    AndroidConfig.Permissions.ensurePermissions(manifest, [
      'android.permission.USE_EXACT_ALARM',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.FOREGROUND_SERVICE',
      // Meant for apps that set exact alarms. Other kinds may not start after a restart.
      'android.permission.FOREGROUND_SERVICE_SYSTEM_EXEMPTED',
      'android.permission.WAKE_LOCK',
      'android.permission.VIBRATE',
      'android.permission.USE_FULL_SCREEN_INTENT',
      // Without it, Android 13 and later show neither the notification nor the ringing screen
      'android.permission.POST_NOTIFICATIONS',
    ]);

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
          // Android itself can still call it
          'android:exported': 'false',
          'android:directBootAware': 'true',
        },
        // Whenever Android has dropped the alarms, or their times may be wrong
        'intent-filter': [
          {
            action: [
              'android.intent.action.LOCKED_BOOT_COMPLETED',
              'android.intent.action.BOOT_COMPLETED',
              'android.intent.action.MY_PACKAGE_REPLACED',
              'android.intent.action.TIME_SET',
              'android.intent.action.TIMEZONE_CHANGED',
              'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED',
            ].map((name) => ({ $: { 'android:name': name } })),
          },
        ],
      } as any);
    }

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
          'android:foregroundServiceType': 'systemExempted',
          'android:directBootAware': 'true',
          'android:exported': 'false',
        },
      } as any);
    }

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
          'android:directBootAware': 'true',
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
