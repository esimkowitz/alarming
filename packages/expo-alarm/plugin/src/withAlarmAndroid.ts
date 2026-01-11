import { ConfigPlugin, withAndroidManifest, AndroidConfig } from 'expo/config-plugins';
import { ExpoAlarmPluginProps } from './withExpoAlarm';

export const withAlarmAndroid: ConfigPlugin<ExpoAlarmPluginProps> = (config, _props) => {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);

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

    return config;
  });

  return config;
};
