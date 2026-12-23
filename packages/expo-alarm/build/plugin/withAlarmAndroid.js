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
            const exists = manifest.manifest['uses-permission'].some((p) => p.$?.['android:name'] === permission);
            if (!exists) {
                manifest.manifest['uses-permission'].push({
                    $: { 'android:name': permission },
                });
            }
        });
        // Add BroadcastReceiver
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
        // Add Foreground Service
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
        // Add AlarmActivity for showing over lock screen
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
    // Copy sound files to Android res/raw directory
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (config) => {
            if (props?.sounds && props.sounds.length > 0) {
                const projectRoot = config.modRequest.projectRoot;
                const androidResRaw = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/raw');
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
exports.withAlarmAndroid = withAlarmAndroid;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUd0QixNQUFNLGdCQUFnQixHQUF1QyxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRTtJQUNwRixNQUFNLEdBQUcsSUFBQSxvQ0FBbUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUM5QyxNQUFNLFFBQVEsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ25DLE1BQU0sZUFBZSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHlCQUF5QixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBRW5GLGdHQUFnRztRQUNoRyxpRkFBaUY7UUFDakYsTUFBTSxZQUFZLEdBQUcsOEJBQWEsQ0FBQyxRQUFRLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDN0UsTUFBTSxPQUFPLEdBQUcsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxFQUFFLEtBQUssQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDMUUsSUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztZQUNqQyxZQUFZLENBQUMsQ0FBQyxDQUFDLHVCQUF1QixDQUFDLEdBQUcsQ0FBQyxHQUFHLE9BQU8sRUFBRSxTQUFTLENBQUMsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFRLENBQUM7UUFDckYsQ0FBQztRQUVELDJCQUEyQjtRQUMzQixNQUFNLFdBQVcsR0FBRztZQUNsQixvQ0FBb0M7WUFDcEMseUNBQXlDO1lBQ3pDLDJDQUEyQztZQUMzQyx1Q0FBdUM7WUFDdkMsc0RBQXNEO1lBQ3RELDhCQUE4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LE1BQU0sU0FBUyxJQUFJLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQztvQkFDckMsTUFBTSxpQkFBaUIsR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFdBQVcsRUFBRSxTQUFTLENBQUMsQ0FBQztvQkFFL0QsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsQ0FBQzt3QkFDckMsa0VBQWtFO3dCQUNsRSxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxDQUFDLGlCQUFpQixDQUFDLENBQUMsV0FBVyxFQUFFLENBQUMsT0FBTyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsQ0FBQzt3QkFDbkYsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsUUFBUSxDQUFDLENBQUM7d0JBQ3BELEVBQUUsQ0FBQyxZQUFZLENBQUMsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLENBQUM7b0JBQy9DLENBQUM7Z0JBQ0gsQ0FBQztZQUNILENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDO0tBQ0YsQ0FBQyxDQUFDO0lBRUgsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyxDQUFDO0FBN0pXLFFBQUEsZ0JBQWdCLG9CQTZKM0IiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhBbmRyb2lkTWFuaWZlc3QsXG4gIHdpdGhEYW5nZXJvdXNNb2QsXG4gIEFuZHJvaWRDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUFuZHJvaWQ6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICBjb25maWcgPSB3aXRoQW5kcm9pZE1hbmlmZXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IG1hbmlmZXN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgbWFpbkFwcGxpY2F0aW9uID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQXBwbGljYXRpb25PclRocm93KG1hbmlmZXN0KTtcblxuICAgIC8vIFNvbWUgZm9sZGFibGVzIGhhdmUgYW5vdGhlciBkZW5zaXR5IG9uIGVhY2ggc2NyZWVuLiBXaXRob3V0IHRoaXMsIEFuZHJvaWQgc3RhcnRzIGV2ZXJ5IHNjcmVlblxuICAgIC8vIG9mIHRoZSBhcHAgYWdhaW4gd2hlbiBpdCBpcyBmb2xkZWQsIGFuZCBhbiBhbGFybSB0aGF0IGlzIGJlaW5nIGVkaXRlZCBpcyBsb3N0LlxuICAgIGNvbnN0IG1haW5BY3Rpdml0eSA9IEFuZHJvaWRDb25maWcuTWFuaWZlc3QuZ2V0TWFpbkFjdGl2aXR5T3JUaHJvdyhtYW5pZmVzdCk7XG4gICAgY29uc3QgY2hhbmdlcyA9IG1haW5BY3Rpdml0eS4kWydhbmRyb2lkOmNvbmZpZ0NoYW5nZXMnXT8uc3BsaXQoJ3wnKSA/PyBbXTtcbiAgICBpZiAoIWNoYW5nZXMuaW5jbHVkZXMoJ2RlbnNpdHknKSkge1xuICAgICAgbWFpbkFjdGl2aXR5LiRbJ2FuZHJvaWQ6Y29uZmlnQ2hhbmdlcyddID0gWy4uLmNoYW5nZXMsICdkZW5zaXR5J10uam9pbignfCcpIGFzIGFueTtcbiAgICB9XG5cbiAgICAvLyBBZGQgcmVxdWlyZWQgcGVybWlzc2lvbnNcbiAgICBjb25zdCBwZXJtaXNzaW9ucyA9IFtcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVVNFX0VYQUNUX0FMQVJNJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uU0NIRURVTEVfRVhBQ1RfQUxBUk0nLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5SRUNFSVZFX0JPT1RfQ09NUExFVEVEJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uRk9SRUdST1VORF9TRVJWSUNFJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uRk9SRUdST1VORF9TRVJWSUNFX01FRElBX1BMQVlCQUNLJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uV0FLRV9MT0NLJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVklCUkFURScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlVTRV9GVUxMX1NDUkVFTl9JTlRFTlQnLFxuICAgIF07XG5cbiAgICBpZiAoIW1hbmlmZXN0Lm1hbmlmZXN0Wyd1c2VzLXBlcm1pc3Npb24nXSkge1xuICAgICAgbWFuaWZlc3QubWFuaWZlc3RbJ3VzZXMtcGVybWlzc2lvbiddID0gW107XG4gICAgfVxuXG4gICAgcGVybWlzc2lvbnMuZm9yRWFjaCgocGVybWlzc2lvbikgPT4ge1xuICAgICAgY29uc3QgZXhpc3RzID0gbWFuaWZlc3QubWFuaWZlc3RbJ3VzZXMtcGVybWlzc2lvbiddIS5zb21lKFxuICAgICAgICAocDogYW55KSA9PiBwLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09IHBlcm1pc3Npb25cbiAgICAgICk7XG5cbiAgICAgIGlmICghZXhpc3RzKSB7XG4gICAgICAgIG1hbmlmZXN0Lm1hbmlmZXN0Wyd1c2VzLXBlcm1pc3Npb24nXSEucHVzaCh7XG4gICAgICAgICAgJDogeyAnYW5kcm9pZDpuYW1lJzogcGVybWlzc2lvbiB9LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEFkZCBCcm9hZGNhc3RSZWNlaXZlclxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIgPSBbXTtcbiAgICB9XG5cbiAgICBjb25zdCByZWNlaXZlckV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlci5zb21lKFxuICAgICAgKHI6IGFueSkgPT4gci4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtUmVjZWl2ZXInXG4gICAgKTtcblxuICAgIGlmICghcmVjZWl2ZXJFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlci5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtUmVjZWl2ZXInLFxuICAgICAgICAgICdhbmRyb2lkOmVuYWJsZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAndHJ1ZScsXG4gICAgICAgIH0sXG4gICAgICAgICdpbnRlbnQtZmlsdGVyJzogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW3sgJDogeyAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BTEFSTV9GSVJFRCcgfSB9XSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW3sgJDogeyAnYW5kcm9pZDpuYW1lJzogJ2FuZHJvaWQuaW50ZW50LmFjdGlvbi5CT09UX0NPTVBMRVRFRCcgfSB9XSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGFjdGlvbjogW1xuICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgJDoge1xuICAgICAgICAgICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6XG4gICAgICAgICAgICAgICAgICAgICdhbmRyb2lkLmFwcC5hY3Rpb24uU0NIRURVTEVfRVhBQ1RfQUxBUk1fUEVSTUlTU0lPTl9TVEFURV9DSEFOR0VEJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSBhcyBhbnkpO1xuICAgIH1cblxuICAgIC8vIEFkZCBGb3JlZ3JvdW5kIFNlcnZpY2VcbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZSA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHNlcnZpY2VFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uc2VydmljZS5zb21lKFxuICAgICAgKHM6IGFueSkgPT4gcy4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZSdcbiAgICApO1xuXG4gICAgaWYgKCFzZXJ2aWNlRXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZS5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6Zm9yZWdyb3VuZFNlcnZpY2VUeXBlJzogJ21lZGlhUGxheWJhY2snLFxuICAgICAgICAgICdhbmRyb2lkOmV4cG9ydGVkJzogJ2ZhbHNlJyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEFkZCBBbGFybUFjdGl2aXR5IGZvciBzaG93aW5nIG92ZXIgbG9jayBzY3JlZW5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eSkge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5ID0gW107XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZpdHlFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkuc29tZShcbiAgICAgIChhOiBhbnkpID0+IGEuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5J1xuICAgICk7XG5cbiAgICBpZiAoIWFjdGl2aXR5RXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkucHVzaCh7XG4gICAgICAgICQ6IHtcbiAgICAgICAgICAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5JyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICdmYWxzZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6c2hvd1doZW5Mb2NrZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6dHVyblNjcmVlbk9uJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOmV4Y2x1ZGVGcm9tUmVjZW50cyc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDp0YXNrQWZmaW5pdHknOiAnJyxcbiAgICAgICAgICAnYW5kcm9pZDp0aGVtZSc6ICdAYW5kcm9pZDpzdHlsZS9UaGVtZS5UcmFuc2x1Y2VudC5Ob1RpdGxlQmFyJyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIC8vIENvcHkgc291bmQgZmlsZXMgdG8gQW5kcm9pZCByZXMvcmF3IGRpcmVjdG9yeVxuICBjb25maWcgPSB3aXRoRGFuZ2Vyb3VzTW9kKGNvbmZpZywgW1xuICAgICdhbmRyb2lkJyxcbiAgICAoY29uZmlnKSA9PiB7XG4gICAgICBpZiAocHJvcHM/LnNvdW5kcyAmJiBwcm9wcy5zb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBwcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290O1xuICAgICAgICBjb25zdCBhbmRyb2lkUmVzUmF3ID0gcGF0aC5qb2luKFxuICAgICAgICAgIGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsXG4gICAgICAgICAgJ2FwcC9zcmMvbWFpbi9yZXMvcmF3J1xuICAgICAgICApO1xuXG4gICAgICAgIC8vIENyZWF0ZSByZXMvcmF3IGRpcmVjdG9yeSBpZiBpdCBkb2Vzbid0IGV4aXN0XG4gICAgICAgIGlmICghZnMuZXhpc3RzU3luYyhhbmRyb2lkUmVzUmF3KSkge1xuICAgICAgICAgIGZzLm1rZGlyU3luYyhhbmRyb2lkUmVzUmF3LCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENvcHkgZWFjaCBzb3VuZCBmaWxlXG4gICAgICAgIGZvciAoY29uc3Qgc291bmRQYXRoIG9mIHByb3BzLnNvdW5kcykge1xuICAgICAgICAgIGNvbnN0IGFic29sdXRlU291bmRQYXRoID0gcGF0aC5yZXNvbHZlKHByb2plY3RSb290LCBzb3VuZFBhdGgpO1xuXG4gICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgICAvLyBBbmRyb2lkIHJlcy9yYXcgcmVxdWlyZXMgbG93ZXJjYXNlIHdpdGggdW5kZXJzY29yZXMsIG5vIGh5cGhlbnNcbiAgICAgICAgICAgIGNvbnN0IGZpbGVOYW1lID0gcGF0aC5iYXNlbmFtZShhYnNvbHV0ZVNvdW5kUGF0aCkudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC8tL2csICdfJyk7XG4gICAgICAgICAgICBjb25zdCBkZXN0UGF0aCA9IHBhdGguam9pbihhbmRyb2lkUmVzUmF3LCBmaWxlTmFtZSk7XG4gICAgICAgICAgICBmcy5jb3B5RmlsZVN5bmMoYWJzb2x1dGVTb3VuZFBhdGgsIGRlc3RQYXRoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGNvbmZpZztcbiAgICB9LFxuICBdKTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==