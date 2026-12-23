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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUd0QixNQUFNLGdCQUFnQixHQUF1QyxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRTtJQUNwRixNQUFNLEdBQUcsSUFBQSxvQ0FBbUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUM5QyxNQUFNLFFBQVEsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ25DLE1BQU0sZUFBZSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHlCQUF5QixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBRW5GLDJCQUEyQjtRQUMzQixNQUFNLFdBQVcsR0FBRztZQUNsQixvQ0FBb0M7WUFDcEMseUNBQXlDO1lBQ3pDLDJDQUEyQztZQUMzQyx1Q0FBdUM7WUFDdkMsc0RBQXNEO1lBQ3RELDhCQUE4QjtZQUM5Qiw0QkFBNEI7WUFDNUIsMkNBQTJDO1NBQzVDLENBQUM7UUFFRixJQUFJLENBQUMsUUFBUSxDQUFDLFFBQVEsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLENBQUM7WUFDMUMsUUFBUSxDQUFDLFFBQVEsQ0FBQyxpQkFBaUIsQ0FBQyxHQUFHLEVBQUUsQ0FBQztRQUM1QyxDQUFDO1FBRUQsV0FBVyxDQUFDLE9BQU8sQ0FBQyxDQUFDLFVBQVUsRUFBRSxFQUFFO1lBQ2pDLE1BQU0sTUFBTSxHQUFHLFFBQVEsQ0FBQyxRQUFRLENBQUMsaUJBQWlCLENBQUUsQ0FBQyxJQUFJLENBQ3ZELENBQUMsQ0FBTSxFQUFFLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsY0FBYyxDQUFDLEtBQUssVUFBVSxDQUNqRCxDQUFDO1lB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Q3BELEVBQUUsQ0FBQyxZQUFZLENBQUMsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLENBQUM7b0JBQy9DLENBQUM7Z0JBQ0gsQ0FBQztZQUNILENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDO0tBQ0YsQ0FBQyxDQUFDO0lBRUgsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyxDQUFDO0FBckpXLFFBQUEsZ0JBQWdCLG9CQXFKM0IiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhBbmRyb2lkTWFuaWZlc3QsXG4gIHdpdGhEYW5nZXJvdXNNb2QsXG4gIEFuZHJvaWRDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUFuZHJvaWQ6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICBjb25maWcgPSB3aXRoQW5kcm9pZE1hbmlmZXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IG1hbmlmZXN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgbWFpbkFwcGxpY2F0aW9uID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQXBwbGljYXRpb25PclRocm93KG1hbmlmZXN0KTtcblxuICAgIC8vIEFkZCByZXF1aXJlZCBwZXJtaXNzaW9uc1xuICAgIGNvbnN0IHBlcm1pc3Npb25zID0gW1xuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5VU0VfRVhBQ1RfQUxBUk0nLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5TQ0hFRFVMRV9FWEFDVF9BTEFSTScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlJFQ0VJVkVfQk9PVF9DT01QTEVURUQnLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5GT1JFR1JPVU5EX1NFUlZJQ0UnLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5GT1JFR1JPVU5EX1NFUlZJQ0VfTUVESUFfUExBWUJBQ0snLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5XQUtFX0xPQ0snLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5WSUJSQVRFJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVVNFX0ZVTExfU0NSRUVOX0lOVEVOVCcsXG4gICAgXTtcblxuICAgIGlmICghbWFuaWZlc3QubWFuaWZlc3RbJ3VzZXMtcGVybWlzc2lvbiddKSB7XG4gICAgICBtYW5pZmVzdC5tYW5pZmVzdFsndXNlcy1wZXJtaXNzaW9uJ10gPSBbXTtcbiAgICB9XG5cbiAgICBwZXJtaXNzaW9ucy5mb3JFYWNoKChwZXJtaXNzaW9uKSA9PiB7XG4gICAgICBjb25zdCBleGlzdHMgPSBtYW5pZmVzdC5tYW5pZmVzdFsndXNlcy1wZXJtaXNzaW9uJ10hLnNvbWUoXG4gICAgICAgIChwOiBhbnkpID0+IHAuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gcGVybWlzc2lvblxuICAgICAgKTtcblxuICAgICAgaWYgKCFleGlzdHMpIHtcbiAgICAgICAgbWFuaWZlc3QubWFuaWZlc3RbJ3VzZXMtcGVybWlzc2lvbiddIS5wdXNoKHtcbiAgICAgICAgICAkOiB7ICdhbmRyb2lkOm5hbWUnOiBwZXJtaXNzaW9uIH0sXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQWRkIEJyb2FkY2FzdFJlY2VpdmVyXG4gICAgaWYgKCFtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlciA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHJlY2VpdmVyRXhpc3RzID0gbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnNvbWUoXG4gICAgICAocjogYW55KSA9PiByLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcidcbiAgICApO1xuXG4gICAgaWYgKCFyZWNlaXZlckV4aXN0cykge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcicsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZW5hYmxlZCc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICd0cnVlJyxcbiAgICAgICAgfSxcbiAgICAgICAgJ2ludGVudC1maWx0ZXInOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbeyAkOiB7ICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFMQVJNX0ZJUkVEJyB9IH1dLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbeyAkOiB7ICdhbmRyb2lkOm5hbWUnOiAnYW5kcm9pZC5pbnRlbnQuYWN0aW9uLkJPT1RfQ09NUExFVEVEJyB9IH1dLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbXG4gICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAkOiB7XG4gICAgICAgICAgICAgICAgICAnYW5kcm9pZDpuYW1lJzpcbiAgICAgICAgICAgICAgICAgICAgJ2FuZHJvaWQuYXBwLmFjdGlvbi5TQ0hFRFVMRV9FWEFDVF9BTEFSTV9QRVJNSVNTSU9OX1NUQVRFX0NIQU5HRUQnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9IGFzIGFueSk7XG4gICAgfVxuXG4gICAgLy8gQWRkIEZvcmVncm91bmQgU2VydmljZVxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLnNlcnZpY2UpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlID0gW107XG4gICAgfVxuXG4gICAgY29uc3Qgc2VydmljZUV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlLnNvbWUoXG4gICAgICAoczogYW55KSA9PiBzLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1TZXJ2aWNlJ1xuICAgICk7XG5cbiAgICBpZiAoIXNlcnZpY2VFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlLnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1TZXJ2aWNlJyxcbiAgICAgICAgICAnYW5kcm9pZDpmb3JlZ3JvdW5kU2VydmljZVR5cGUnOiAnbWVkaWFQbGF5YmFjaycsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAnZmFsc2UnLFxuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQWRkIEFsYXJtQWN0aXZpdHkgZm9yIHNob3dpbmcgb3ZlciBsb2NrIHNjcmVlblxuICAgIGlmICghbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5KSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkgPSBbXTtcbiAgICB9XG5cbiAgICBjb25zdCBhY3Rpdml0eUV4aXN0cyA9IG1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eS5zb21lKFxuICAgICAgKGE6IGFueSkgPT4gYS4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtQWN0aXZpdHknXG4gICAgKTtcblxuICAgIGlmICghYWN0aXZpdHlFeGlzdHMpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eS5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtQWN0aXZpdHknLFxuICAgICAgICAgICdhbmRyb2lkOmV4cG9ydGVkJzogJ2ZhbHNlJyxcbiAgICAgICAgICAnYW5kcm9pZDpzaG93V2hlbkxvY2tlZCc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDp0dXJuU2NyZWVuT24nOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhjbHVkZUZyb21SZWNlbnRzJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOnRhc2tBZmZpbml0eSc6ICcnLFxuICAgICAgICAgICdhbmRyb2lkOnRoZW1lJzogJ0BhbmRyb2lkOnN0eWxlL1RoZW1lLlRyYW5zbHVjZW50Lk5vVGl0bGVCYXInLFxuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBBbmRyb2lkIHJlcy9yYXcgZGlyZWN0b3J5XG4gIGNvbmZpZyA9IHdpdGhEYW5nZXJvdXNNb2QoY29uZmlnLCBbXG4gICAgJ2FuZHJvaWQnLFxuICAgIChjb25maWcpID0+IHtcbiAgICAgIGlmIChwcm9wcz8uc291bmRzICYmIHByb3BzLnNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG4gICAgICAgIGNvbnN0IGFuZHJvaWRSZXNSYXcgPSBwYXRoLmpvaW4oXG4gICAgICAgICAgY29uZmlnLm1vZFJlcXVlc3QucGxhdGZvcm1Qcm9qZWN0Um9vdCxcbiAgICAgICAgICAnYXBwL3NyYy9tYWluL3Jlcy9yYXcnXG4gICAgICAgICk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIHJlcy9yYXcgZGlyZWN0b3J5IGlmIGl0IGRvZXNuJ3QgZXhpc3RcbiAgICAgICAgaWYgKCFmcy5leGlzdHNTeW5jKGFuZHJvaWRSZXNSYXcpKSB7XG4gICAgICAgICAgZnMubWtkaXJTeW5jKGFuZHJvaWRSZXNSYXcsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ29weSBlYWNoIHNvdW5kIGZpbGVcbiAgICAgICAgZm9yIChjb25zdCBzb3VuZFBhdGggb2YgcHJvcHMuc291bmRzKSB7XG4gICAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdW5kUGF0aCk7XG5cbiAgICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCkpIHtcbiAgICAgICAgICAgIC8vIEFuZHJvaWQgcmVzL3JhdyByZXF1aXJlcyBsb3dlcmNhc2Ugd2l0aCB1bmRlcnNjb3Jlcywgbm8gaHlwaGVuc1xuICAgICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBwYXRoLmJhc2VuYW1lKGFic29sdXRlU291bmRQYXRoKS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoLy0vZywgJ18nKTtcbiAgICAgICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKGFuZHJvaWRSZXNSYXcsIGZpbGVOYW1lKTtcbiAgICAgICAgICAgIGZzLmNvcHlGaWxlU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCwgZGVzdFBhdGgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0sXG4gIF0pO1xuXG4gIHJldHVybiBjb25maWc7XG59O1xuIl19