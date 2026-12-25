"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.withAlarmAndroid = void 0;
const config_plugins_1 = require("expo/config-plugins");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const sounds_1 = require("./sounds");
const withAlarmAndroid = (config, props) => {
    config = (0, config_plugins_1.withAndroidManifest)(config, (config) => {
        const manifest = config.modResults;
        const mainApplication = config_plugins_1.AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
        // Some foldables have another density on each screen. Without this, Android starts every screen
        // of the app again when it is folded, and an alarm that is being edited is lost.
        const mainActivity = config_plugins_1.AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
        const changes = mainActivity.$['android:configChanges']?.split('|') ?? [];
        if (!changes.includes('density')) {
            mainActivity.$['android:configChanges'] = [...changes, 'density'].join('|');
        }
        config_plugins_1.AndroidConfig.Permissions.ensurePermissions(manifest, [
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
        const receiverExists = mainApplication.receiver.some((r) => r.$?.['android:name'] === 'expo.modules.alarm.AlarmReceiver');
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
            });
        }
        if (!mainApplication.service) {
            mainApplication.service = [];
        }
        const serviceExists = mainApplication.service.some((s) => s.$?.['android:name'] === 'expo.modules.alarm.AlarmService');
        if (!serviceExists) {
            mainApplication.service.push({
                $: {
                    'android:name': 'expo.modules.alarm.AlarmService',
                    'android:foregroundServiceType': 'systemExempted',
                    'android:directBootAware': 'true',
                    'android:exported': 'false',
                },
            });
        }
        if (!mainApplication.activity) {
            mainApplication.activity = [];
        }
        const activityExists = mainApplication.activity.some((a) => a.$?.['android:name'] === 'expo.modules.alarm.AlarmActivity');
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
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (config) => {
            const sounds = (0, sounds_1.bundledSounds)(props);
            if (sounds.length > 0) {
                const projectRoot = config.modRequest.projectRoot;
                const androidResRaw = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/raw');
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
exports.withAlarmAndroid = withAlarmAndroid;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUM3QixxQ0FBeUM7QUFHbEMsTUFBTSxnQkFBZ0IsR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDcEYsTUFBTSxHQUFHLElBQUEsb0NBQW1CLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDOUMsTUFBTSxRQUFRLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUNuQyxNQUFNLGVBQWUsR0FBRyw4QkFBYSxDQUFDLFFBQVEsQ0FBQyx5QkFBeUIsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUVuRixnR0FBZ0c7UUFDaEcsaUZBQWlGO1FBQ2pGLE1BQU0sWUFBWSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHNCQUFzQixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzdFLE1BQU0sT0FBTyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsdUJBQXVCLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzFFLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7WUFDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxHQUFHLENBQUMsR0FBRyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBUSxDQUFDO1FBQ3JGLENBQUM7UUFFRCw4QkFBYSxDQUFDLFdBQVcsQ0FBQyxpQkFBaUIsQ0FBQyxRQUFRLEVBQUU7WUFDcEQsb0NBQW9DO1lBQ3BDLHlDQUF5QztZQUN6QywyQ0FBMkM7WUFDM0MsdUNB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Q0FBQztBQUNoQixDQUFDLENBQUM7QUF2SVcsUUFBQSxnQkFBZ0Isb0JBdUkzQiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7XG4gIENvbmZpZ1BsdWdpbixcbiAgd2l0aEFuZHJvaWRNYW5pZmVzdCxcbiAgd2l0aERhbmdlcm91c01vZCxcbiAgQW5kcm9pZENvbmZpZyxcbn0gZnJvbSAnZXhwby9jb25maWctcGx1Z2lucyc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgYnVuZGxlZFNvdW5kcyB9IGZyb20gJy4vc291bmRzJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUFuZHJvaWQ6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICBjb25maWcgPSB3aXRoQW5kcm9pZE1hbmlmZXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IG1hbmlmZXN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgbWFpbkFwcGxpY2F0aW9uID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQXBwbGljYXRpb25PclRocm93KG1hbmlmZXN0KTtcblxuICAgIC8vIFNvbWUgZm9sZGFibGVzIGhhdmUgYW5vdGhlciBkZW5zaXR5IG9uIGVhY2ggc2NyZWVuLiBXaXRob3V0IHRoaXMsIEFuZHJvaWQgc3RhcnRzIGV2ZXJ5IHNjcmVlblxuICAgIC8vIG9mIHRoZSBhcHAgYWdhaW4gd2hlbiBpdCBpcyBmb2xkZWQsIGFuZCBhbiBhbGFybSB0aGF0IGlzIGJlaW5nIGVkaXRlZCBpcyBsb3N0LlxuICAgIGNvbnN0IG1haW5BY3Rpdml0eSA9IEFuZHJvaWRDb25maWcuTWFuaWZlc3QuZ2V0TWFpbkFjdGl2aXR5T3JUaHJvdyhtYW5pZmVzdCk7XG4gICAgY29uc3QgY2hhbmdlcyA9IG1haW5BY3Rpdml0eS4kWydhbmRyb2lkOmNvbmZpZ0NoYW5nZXMnXT8uc3BsaXQoJ3wnKSA/PyBbXTtcbiAgICBpZiAoIWNoYW5nZXMuaW5jbHVkZXMoJ2RlbnNpdHknKSkge1xuICAgICAgbWFpbkFjdGl2aXR5LiRbJ2FuZHJvaWQ6Y29uZmlnQ2hhbmdlcyddID0gWy4uLmNoYW5nZXMsICdkZW5zaXR5J10uam9pbignfCcpIGFzIGFueTtcbiAgICB9XG5cbiAgICBBbmRyb2lkQ29uZmlnLlBlcm1pc3Npb25zLmVuc3VyZVBlcm1pc3Npb25zKG1hbmlmZXN0LCBbXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlVTRV9FWEFDVF9BTEFSTScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlNDSEVEVUxFX0VYQUNUX0FMQVJNJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uUkVDRUlWRV9CT09UX0NPTVBMRVRFRCcsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLkZPUkVHUk9VTkRfU0VSVklDRScsXG4gICAgICAvLyBNZWFudCBmb3IgYXBwcyB0aGF0IHNldCBleGFjdCBhbGFybXMuIE90aGVyIGtpbmRzIG1heSBub3Qgc3RhcnQgYWZ0ZXIgYSByZXN0YXJ0LlxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5GT1JFR1JPVU5EX1NFUlZJQ0VfU1lTVEVNX0VYRU1QVEVEJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uV0FLRV9MT0NLJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVklCUkFURScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlVTRV9GVUxMX1NDUkVFTl9JTlRFTlQnLFxuICAgICAgLy8gV2l0aG91dCBpdCwgQW5kcm9pZCAxMyBhbmQgbGF0ZXIgc2hvdyBuZWl0aGVyIHRoZSBub3RpZmljYXRpb24gbm9yIHRoZSByaW5naW5nIHNjcmVlblxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5QT1NUX05PVElGSUNBVElPTlMnLFxuICAgIF0pO1xuXG4gICAgaWYgKCFtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlciA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHJlY2VpdmVyRXhpc3RzID0gbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnNvbWUoXG4gICAgICAocjogYW55KSA9PiByLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcidcbiAgICApO1xuXG4gICAgaWYgKCFyZWNlaXZlckV4aXN0cykge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcicsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZW5hYmxlZCc6ICd0cnVlJyxcbiAgICAgICAgICAvLyBBbmRyb2lkIGl0c2VsZiBjYW4gc3RpbGwgY2FsbCBpdFxuICAgICAgICAgICdhbmRyb2lkOmV4cG9ydGVkJzogJ2ZhbHNlJyxcbiAgICAgICAgICAnYW5kcm9pZDpkaXJlY3RCb290QXdhcmUnOiAndHJ1ZScsXG4gICAgICAgIH0sXG4gICAgICAgIC8vIFdoZW5ldmVyIEFuZHJvaWQgaGFzIGRyb3BwZWQgdGhlIGFsYXJtcywgb3IgdGhlaXIgdGltZXMgbWF5IGJlIHdyb25nXG4gICAgICAgICdpbnRlbnQtZmlsdGVyJzogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW1xuICAgICAgICAgICAgICAnYW5kcm9pZC5pbnRlbnQuYWN0aW9uLkxPQ0tFRF9CT09UX0NPTVBMRVRFRCcsXG4gICAgICAgICAgICAgICdhbmRyb2lkLmludGVudC5hY3Rpb24uQk9PVF9DT01QTEVURUQnLFxuICAgICAgICAgICAgICAnYW5kcm9pZC5pbnRlbnQuYWN0aW9uLk1ZX1BBQ0tBR0VfUkVQTEFDRUQnLFxuICAgICAgICAgICAgICAnYW5kcm9pZC5pbnRlbnQuYWN0aW9uLlRJTUVfU0VUJyxcbiAgICAgICAgICAgICAgJ2FuZHJvaWQuaW50ZW50LmFjdGlvbi5USU1FWk9ORV9DSEFOR0VEJyxcbiAgICAgICAgICAgICAgJ2FuZHJvaWQuYXBwLmFjdGlvbi5TQ0hFRFVMRV9FWEFDVF9BTEFSTV9QRVJNSVNTSU9OX1NUQVRFX0NIQU5HRUQnLFxuICAgICAgICAgICAgXS5tYXAoKG5hbWUpID0+ICh7ICQ6IHsgJ2FuZHJvaWQ6bmFtZSc6IG5hbWUgfSB9KSksXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0gYXMgYW55KTtcbiAgICB9XG5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZSA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHNlcnZpY2VFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uc2VydmljZS5zb21lKFxuICAgICAgKHM6IGFueSkgPT4gcy4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZSdcbiAgICApO1xuXG4gICAgaWYgKCFzZXJ2aWNlRXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZS5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6Zm9yZWdyb3VuZFNlcnZpY2VUeXBlJzogJ3N5c3RlbUV4ZW1wdGVkJyxcbiAgICAgICAgICAnYW5kcm9pZDpkaXJlY3RCb290QXdhcmUnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAnZmFsc2UnLFxuICAgICAgICB9LFxuICAgICAgfSBhcyBhbnkpO1xuICAgIH1cblxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5KSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkgPSBbXTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3Rpdml0eUV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eS5zb21lKFxuICAgICAgKGE6IGFueSkgPT4gYS4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtQWN0aXZpdHknXG4gICAgKTtcblxuICAgIGlmICghYWN0aXZpdHlFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eS5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtQWN0aXZpdHknLFxuICAgICAgICAgICdhbmRyb2lkOmV4cG9ydGVkJzogJ2ZhbHNlJyxcbiAgICAgICAgICAnYW5kcm9pZDpkaXJlY3RCb290QXdhcmUnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6c2hvd1doZW5Mb2NrZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6dHVyblNjcmVlbk9uJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOmV4Y2x1ZGVGcm9tUmVjZW50cyc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDp0YXNrQWZmaW5pdHknOiAnJyxcbiAgICAgICAgICAnYW5kcm9pZDp0aGVtZSc6ICdAYW5kcm9pZDpzdHlsZS9UaGVtZS5UcmFuc2x1Y2VudC5Ob1RpdGxlQmFyJyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIGNvbmZpZyA9IHdpdGhEYW5nZXJvdXNNb2QoY29uZmlnLCBbXG4gICAgJ2FuZHJvaWQnLFxuICAgIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IHNvdW5kcyA9IGJ1bmRsZWRTb3VuZHMocHJvcHMpO1xuICAgICAgaWYgKHNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG4gICAgICAgIGNvbnN0IGFuZHJvaWRSZXNSYXcgPSBwYXRoLmpvaW4oXG4gICAgICAgICAgY29uZmlnLm1vZFJlcXVlc3QucGxhdGZvcm1Qcm9qZWN0Um9vdCxcbiAgICAgICAgICAnYXBwL3NyYy9tYWluL3Jlcy9yYXcnXG4gICAgICAgICk7XG5cbiAgICAgICAgZnMubWtkaXJTeW5jKGFuZHJvaWRSZXNSYXcsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuXG4gICAgICAgIGZvciAoY29uc3QgeyBzb3VyY2UsIG5hbWUgfSBvZiBzb3VuZHMpIHtcbiAgICAgICAgICBjb25zdCBhYnNvbHV0ZVNvdW5kUGF0aCA9IHBhdGgucmVzb2x2ZShwcm9qZWN0Um9vdCwgc291cmNlKTtcblxuICAgICAgICAgIGlmIChmcy5leGlzdHNTeW5jKGFic29sdXRlU291bmRQYXRoKSkge1xuICAgICAgICAgICAgLy8gUmVzb3VyY2UgbmFtZXMgYWxsb3cgbm8gY2FwaXRhbHMgb3IgaHlwaGVucy4gQWxhcm1QbGF5ZXIuc291bmRVcmkgZG9lcyB0aGUgc2FtZS5cbiAgICAgICAgICAgIGNvbnN0IGZpbGVOYW1lID0gbmFtZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoLy0vZywgJ18nKTtcbiAgICAgICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKGFuZHJvaWRSZXNSYXcsIGZpbGVOYW1lKTtcbiAgICAgICAgICAgIGZzLmNvcHlGaWxlU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCwgZGVzdFBhdGgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0sXG4gIF0pO1xuXG4gIHJldHVybiBjb25maWc7XG59O1xuIl19