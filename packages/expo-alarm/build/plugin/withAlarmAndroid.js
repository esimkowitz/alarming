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
            'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
            'android.permission.WAKE_LOCK',
            'android.permission.VIBRATE',
            'android.permission.USE_FULL_SCREEN_INTENT',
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
                                    'android:name': 'android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED',
                                },
                            },
                        ],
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
                    'android:foregroundServiceType': 'mediaPlayback',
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
                        // Resource names allow no capitals or hyphens. AlarmService.getSoundUri does the same.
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUM3QixxQ0FBeUM7QUFHbEMsTUFBTSxnQkFBZ0IsR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDcEYsTUFBTSxHQUFHLElBQUEsb0NBQW1CLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDOUMsTUFBTSxRQUFRLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUNuQyxNQUFNLGVBQWUsR0FBRyw4QkFBYSxDQUFDLFFBQVEsQ0FBQyx5QkFBeUIsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUVuRixnR0FBZ0c7UUFDaEcsaUZBQWlGO1FBQ2pGLE1BQU0sWUFBWSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHNCQUFzQixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzdFLE1BQU0sT0FBTyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsdUJBQXVCLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzFFLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7WUFDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxHQUFHLENBQUMsR0FBRyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBUSxDQUFDO1FBQ3JGLENBQUM7UUFFRCw4QkFBYSxDQUFDLFdBQVcsQ0FBQyxpQkFBaUIsQ0FBQyxRQUFRLEVBQUU7WUFDcEQsb0NBQW9DO1lBQ3BDLHlDQUF5QztZQUN6QywyQ0FBMkM7WUFDM0MsdUNBQXVDO1lBQ3ZDLHNEQUFzRDtZQUN0RCw4QkFBOEI7WUFDOUIsNEJBQTRCO1lBQzVCLDJDQUEyQztTQUM1QyxDQUFDLENBQUM7UUFFSCxJQUFJLENBQUMsZUFBZSxDQUFDLFFBQVEsRUFBRSxDQUFDO1lBQzlCLGVBQWUsQ0FBQyxRQUFRLEdBQUcsRUFBRSxDQUFDO1FBQ2hDLENBQUM7UUFFRCxNQUFNLGNBQWMsR0FBRyxlQUFlLENBQUMsUUFBUSxDQUFDLElBQUksQ0FDbEQsQ0FBQyxDQUFNLEVBQUUsRUFBRSxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxjQUFjLENBQUMsS0FBSyxrQ0FBa0MsQ0FDekUsQ0FBQztRQUVGLElBQUksQ0FBQyxjQUFjLEVBQUUsQ0FBQztZQUNwQixlQUFlLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQztnQkFDNUIsQ0FBQyxFQUFFO29CQUNELGNBQWMsRUFBRSxrQ0FBa0M7b0JBQ2xELGlCQUFpQixFQUFFLE1BQU07b0JBQ3pCLGtCQUFrQixFQUFFLE1BQU07aUJBQzNCO2dCQUNELGVBQWUsRUFBRTtvQkFDZjt3QkFDRSxNQUFNLEVBQUUsQ0FBQyxFQUFFLENBQUMsRUFBRSxFQUFFLGNBQWMsRUFBRSxnQ0FBZ0MsRUFBRSxFQUFFLENBQUM7cUJBQ3RFO29CQUNEO3dCQUNFLE1BQU0sRUFBRSxDQUFDLEVBQUUsQ0FBQyxFQUFFLEVBQUUsY0FBYyxFQUFFLHNDQUFzQyxFQUFFLEVBQUUsQ0FBQztxQkFDNUU7b0JBQ0Q7d0JBQ0UsTUFBTSxFQUFFOzRCQUNOO2dDQUNFLENBQUMsRUFBRTtvQ0FDRCxjQUFjLEVBQ1osa0VBQWtFO2lDQUNyRTs2QkFDRjt5QkFDRjtxQkFDRjtpQkFDRjthQUNLLENBQUMsQ0FBQztRQUNaLENBQUM7UUFFRCxJQUFJLENBQUMsZUFBZSxDQUFDLE9BQU8sRUFBRSxDQUFDO1lBQzdCLGVBQWUsQ0FBQyxPQUFPLEdBQUcsRUFBRSxDQUFDO1FBQy9CLENBQUM7UUFFRCxNQUFNLGFBQWEsR0FBRyxlQUFlLENBQUMsT0FBTyxDQUFDLElBQUksQ0FDaEQsQ0FBQyxDQUFNLEVBQUUsRUFBRSxDQUFDLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxjQUFjLENBQUMsS0FBSyxpQ0FBaUMsQ0FDeEUsQ0FBQztRQUVGLElBQUksQ0FBQyxhQUFhLEVBQUUsQ0FBQztZQUNuQixlQUFlLENBQUMsT0FBTyxDQUFDLElBQUksQ0FBQztnQkFDM0IsQ0FBQyxFQUFFO29CQUNELGNBQWMsRUFBRSxpQ0FBaUM7b0JBQ2pELCtCQUErQixFQUFFLGVBQWU7b0JBQ2hELGtCQUFrQixFQUFFLE9BQU87aUJBQzVCO2FBQ0YsQ0FBQyxDQUFDO1FBQ0wsQ0FBQztRQUVELElBQUksQ0FBQyxlQUFlLENBQUMsUUFBUSxFQUFFLENBQUM7WUFDOUIsZUFBZSxDQUFDLFFBQVEsR0FBRyxFQUFFLENBQUM7UUFDaEMsQ0FBQztRQUVELE1BQU0sY0FBYyxHQUFHLGVBQWUsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUNsRCxDQUFDLENBQU0sRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLGNBQWMsQ0FBQyxLQUFLLGtDQUFrQyxDQUN6RSxDQUFDO1FBRUYsSUFBSSxDQUFDLGNBQWMsRUFBRSxDQUFDO1lBQ3BCLGVBQWUsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDO2dCQUM1QixDQUFDLEVBQUU7b0JBQ0QsY0FBYyxFQUFFLGtDQUFrQztvQkFDbEQsa0JBQWtCLEVBQUUsT0FBTztvQkFDM0Isd0JBQXdCLEVBQUUsTUFBTTtvQkFDaEMsc0JBQXNCLEVBQUUsTUFBTTtvQkFDOUIsNEJBQTRCLEVBQUUsTUFBTTtvQkFDcEMsc0JBQXNCLEVBQUUsRUFBRTtvQkFDMUIsZUFBZSxFQUFFLDZDQUE2QztpQkFDL0Q7YUFDRixDQUFDLENBQUM7UUFDTCxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxNQUFNLEdBQUcsSUFBQSxpQ0FBZ0IsRUFBQyxNQUFNLEVBQUU7UUFDaEMsU0FBUztRQUNULENBQUMsTUFBTSxFQUFFLEVBQUU7WUFDVCxNQUFNLE1BQU0sR0FBRyxJQUFBLHNCQUFhLEVBQUMsS0FBSyxDQUFDLENBQUM7WUFDcEMsSUFBSSxNQUFNLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO2dCQUN0QixNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQztnQkFDbEQsTUFBTSxhQUFhLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FDN0IsTUFBTSxDQUFDLFVBQVUsQ0FBQyxtQkFBbUIsRUFDckMsc0JBQXNCLENBQ3ZCLENBQUM7Z0JBRUYsRUFBRSxDQUFDLFNBQVMsQ0FBQyxhQUFhLEVBQUUsRUFBRSxTQUFTLEVBQUUsSUFBSSxFQUFFLENBQUMsQ0FBQztnQkFFakQsS0FBSyxNQUFNLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxJQUFJLE1BQU0sRUFBRSxDQUFDO29CQUN0QyxNQUFNLGlCQUFpQixHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsV0FBVyxFQUFFLE1BQU0sQ0FBQyxDQUFDO29CQUU1RCxJQUFJLEVBQUUsQ0FBQyxVQUFVLENBQUMsaUJBQWlCLENBQUMsRUFBRSxDQUFDO3dCQUNyQyx1RkFBdUY7d0JBQ3ZGLE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxXQUFXLEVBQUUsQ0FBQyxPQUFPLENBQUMsSUFBSSxFQUFFLEdBQUcsQ0FBQyxDQUFDO3dCQUN2RCxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLGFBQWEsRUFBRSxRQUFRLENBQUMsQ0FBQzt3QkFDcEQsRUFBRSxDQUFDLFlBQVksQ0FBQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFDL0MsQ0FBQztnQkFDSCxDQUFDO1lBQ0gsQ0FBQztZQUVELE9BQU8sTUFBTSxDQUFDO1FBQ2hCLENBQUM7S0FDRixDQUFDLENBQUM7SUFFSCxPQUFPLE1BQU0sQ0FBQztBQUNoQixDQUFDLENBQUM7QUFySVcsUUFBQSxnQkFBZ0Isb0JBcUkzQiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7XG4gIENvbmZpZ1BsdWdpbixcbiAgd2l0aEFuZHJvaWRNYW5pZmVzdCxcbiAgd2l0aERhbmdlcm91c01vZCxcbiAgQW5kcm9pZENvbmZpZyxcbn0gZnJvbSAnZXhwby9jb25maWctcGx1Z2lucyc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgYnVuZGxlZFNvdW5kcyB9IGZyb20gJy4vc291bmRzJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUFuZHJvaWQ6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICBjb25maWcgPSB3aXRoQW5kcm9pZE1hbmlmZXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IG1hbmlmZXN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgbWFpbkFwcGxpY2F0aW9uID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQXBwbGljYXRpb25PclRocm93KG1hbmlmZXN0KTtcblxuICAgIC8vIFNvbWUgZm9sZGFibGVzIGhhdmUgYW5vdGhlciBkZW5zaXR5IG9uIGVhY2ggc2NyZWVuLiBXaXRob3V0IHRoaXMsIEFuZHJvaWQgc3RhcnRzIGV2ZXJ5IHNjcmVlblxuICAgIC8vIG9mIHRoZSBhcHAgYWdhaW4gd2hlbiBpdCBpcyBmb2xkZWQsIGFuZCBhbiBhbGFybSB0aGF0IGlzIGJlaW5nIGVkaXRlZCBpcyBsb3N0LlxuICAgIGNvbnN0IG1haW5BY3Rpdml0eSA9IEFuZHJvaWRDb25maWcuTWFuaWZlc3QuZ2V0TWFpbkFjdGl2aXR5T3JUaHJvdyhtYW5pZmVzdCk7XG4gICAgY29uc3QgY2hhbmdlcyA9IG1haW5BY3Rpdml0eS4kWydhbmRyb2lkOmNvbmZpZ0NoYW5nZXMnXT8uc3BsaXQoJ3wnKSA/PyBbXTtcbiAgICBpZiAoIWNoYW5nZXMuaW5jbHVkZXMoJ2RlbnNpdHknKSkge1xuICAgICAgbWFpbkFjdGl2aXR5LiRbJ2FuZHJvaWQ6Y29uZmlnQ2hhbmdlcyddID0gWy4uLmNoYW5nZXMsICdkZW5zaXR5J10uam9pbignfCcpIGFzIGFueTtcbiAgICB9XG5cbiAgICBBbmRyb2lkQ29uZmlnLlBlcm1pc3Npb25zLmVuc3VyZVBlcm1pc3Npb25zKG1hbmlmZXN0LCBbXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlVTRV9FWEFDVF9BTEFSTScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlNDSEVEVUxFX0VYQUNUX0FMQVJNJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uUkVDRUlWRV9CT09UX0NPTVBMRVRFRCcsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLkZPUkVHUk9VTkRfU0VSVklDRScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLkZPUkVHUk9VTkRfU0VSVklDRV9NRURJQV9QTEFZQkFDSycsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLldBS0VfTE9DSycsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlZJQlJBVEUnLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5VU0VfRlVMTF9TQ1JFRU5fSU5URU5UJyxcbiAgICBdKTtcblxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIgPSBbXTtcbiAgICB9XG5cbiAgICBjb25zdCByZWNlaXZlckV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlci5zb21lKFxuICAgICAgKHI6IGFueSkgPT4gci4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtUmVjZWl2ZXInXG4gICAgKTtcblxuICAgIGlmICghcmVjZWl2ZXJFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlci5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtUmVjZWl2ZXInLFxuICAgICAgICAgICdhbmRyb2lkOmVuYWJsZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAndHJ1ZScsXG4gICAgICAgIH0sXG4gICAgICAgICdpbnRlbnQtZmlsdGVyJzogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW3sgJDogeyAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BTEFSTV9GSVJFRCcgfSB9XSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW3sgJDogeyAnYW5kcm9pZDpuYW1lJzogJ2FuZHJvaWQuaW50ZW50LmFjdGlvbi5CT09UX0NPTVBMRVRFRCcgfSB9XSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW1xuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgJDoge1xuICAgICAgICAgICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6XG4gICAgICAgICAgICAgICAgICAgICdhbmRyb2lkLmFwcC5hY3Rpb24uU0NIRURVTEVfRVhBQ1RfQUxBUk1fUEVSTUlTU0lPTl9TVEFURV9DSEFOR0VEJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSBhcyBhbnkpO1xuICAgIH1cblxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLnNlcnZpY2UpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlID0gW107XG4gICAgfVxuXG4gICAgY29uc3Qgc2VydmljZUV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlLnNvbWUoXG4gICAgICAoczogYW55KSA9PiBzLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1TZXJ2aWNlJ1xuICAgICk7XG5cbiAgICBpZiAoIXNlcnZpY2VFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlLnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1TZXJ2aWNlJyxcbiAgICAgICAgICAnYW5kcm9pZDpmb3JlZ3JvdW5kU2VydmljZVR5cGUnOiAnbWVkaWFQbGF5YmFjaycsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAnZmFsc2UnLFxuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKCFtYWluQXBwbGljYXRpb24uYWN0aXZpdHkpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eSA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2aXR5RXhpc3RzID0gbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5LnNvbWUoXG4gICAgICAoYTogYW55KSA9PiBhLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1BY3Rpdml0eSdcbiAgICApO1xuXG4gICAgaWYgKCFhY3Rpdml0eUV4aXN0cykge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5LnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1BY3Rpdml0eScsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAnZmFsc2UnLFxuICAgICAgICAgICdhbmRyb2lkOnNob3dXaGVuTG9ja2VkJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOnR1cm5TY3JlZW5Pbic6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDpleGNsdWRlRnJvbVJlY2VudHMnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6dGFza0FmZmluaXR5JzogJycsXG4gICAgICAgICAgJ2FuZHJvaWQ6dGhlbWUnOiAnQGFuZHJvaWQ6c3R5bGUvVGhlbWUuVHJhbnNsdWNlbnQuTm9UaXRsZUJhcicsXG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICBjb25maWcgPSB3aXRoRGFuZ2Vyb3VzTW9kKGNvbmZpZywgW1xuICAgICdhbmRyb2lkJyxcbiAgICAoY29uZmlnKSA9PiB7XG4gICAgICBjb25zdCBzb3VuZHMgPSBidW5kbGVkU291bmRzKHByb3BzKTtcbiAgICAgIGlmIChzb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBwcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290O1xuICAgICAgICBjb25zdCBhbmRyb2lkUmVzUmF3ID0gcGF0aC5qb2luKFxuICAgICAgICAgIGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsXG4gICAgICAgICAgJ2FwcC9zcmMvbWFpbi9yZXMvcmF3J1xuICAgICAgICApO1xuXG4gICAgICAgIGZzLm1rZGlyU3luYyhhbmRyb2lkUmVzUmF3LCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcblxuICAgICAgICBmb3IgKGNvbnN0IHsgc291cmNlLCBuYW1lIH0gb2Ygc291bmRzKSB7XG4gICAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdXJjZSk7XG5cbiAgICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCkpIHtcbiAgICAgICAgICAgIC8vIFJlc291cmNlIG5hbWVzIGFsbG93IG5vIGNhcGl0YWxzIG9yIGh5cGhlbnMuIEFsYXJtU2VydmljZS5nZXRTb3VuZFVyaSBkb2VzIHRoZSBzYW1lLlxuICAgICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBuYW1lLnRvTG93ZXJDYXNlKCkucmVwbGFjZSgvLS9nLCAnXycpO1xuICAgICAgICAgICAgY29uc3QgZGVzdFBhdGggPSBwYXRoLmpvaW4oYW5kcm9pZFJlc1JhdywgZmlsZU5hbWUpO1xuICAgICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBjb25maWc7XG4gICAgfSxcbiAgXSk7XG5cbiAgcmV0dXJuIGNvbmZpZztcbn07XG4iXX0=