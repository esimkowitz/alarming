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
            if (props?.sounds && props.sounds.length > 0) {
                const projectRoot = config.modRequest.projectRoot;
                const androidResRaw = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/raw');
                fs.mkdirSync(androidResRaw, { recursive: true });
                for (const soundPath of props.sounds) {
                    const absoluteSoundPath = path.resolve(projectRoot, soundPath);
                    if (fs.existsSync(absoluteSoundPath)) {
                        // Resource names allow no capitals or hyphens. AlarmService.getSoundUri does the same.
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUd0QixNQUFNLGdCQUFnQixHQUF1QyxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRTtJQUNwRixNQUFNLEdBQUcsSUFBQSxvQ0FBbUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUM5QyxNQUFNLFFBQVEsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ25DLE1BQU0sZUFBZSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHlCQUF5QixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBRW5GLGdHQUFnRztRQUNoRyxpRkFBaUY7UUFDakYsTUFBTSxZQUFZLEdBQUcsOEJBQWEsQ0FBQyxRQUFRLENBQUMsc0JBQXNCLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDN0UsTUFBTSxPQUFPLEdBQUcsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxFQUFFLEtBQUssQ0FBQyxHQUFHLENBQUMsSUFBSSxFQUFFLENBQUM7UUFDMUUsSUFBSSxDQUFDLE9BQU8sQ0FBQyxRQUFRLENBQUMsU0FBUyxDQUFDLEVBQUUsQ0FBQztZQUNqQyxZQUFZLENBQUMsQ0FBQyxDQUFDLHVCQUF1QixDQUFDLEdBQUcsQ0FBQyxHQUFHLE9BQU8sRUFBRSxTQUFTLENBQUMsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFRLENBQUM7UUFDckYsQ0FBQztRQUVELDhCQUFhLENBQUMsV0FBVyxDQUFDLGlCQUFpQixDQUFDLFFBQVEsRUFBRTtZQUNwRCxvQ0FBb0M7WUFDcEMseUNBQXlDO1lBQ3pDLDJDQUEyQztZQUMzQyx1Q0FBdUM7WUFDdkMsc0RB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dCxcbiAgd2l0aERhbmdlcm91c01vZCxcbiAgQW5kcm9pZENvbmZpZyxcbn0gZnJvbSAnZXhwby9jb25maWctcGx1Z2lucyc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5leHBvcnQgY29uc3Qgd2l0aEFsYXJtQW5kcm9pZDogQ29uZmlnUGx1Z2luPEV4cG9BbGFybVBsdWdpblByb3BzPiA9IChjb25maWcsIHByb3BzKSA9PiB7XG4gIGNvbmZpZyA9IHdpdGhBbmRyb2lkTWFuaWZlc3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgbWFuaWZlc3QgPSBjb25maWcubW9kUmVzdWx0cztcbiAgICBjb25zdCBtYWluQXBwbGljYXRpb24gPSBBbmRyb2lkQ29uZmlnLk1hbmlmZXN0LmdldE1haW5BcHBsaWNhdGlvbk9yVGhyb3cobWFuaWZlc3QpO1xuXG4gICAgLy8gU29tZSBmb2xkYWJsZXMgaGF2ZSBhbm90aGVyIGRlbnNpdHkgb24gZWFjaCBzY3JlZW4uIFdpdGhvdXQgdGhpcywgQW5kcm9pZCBzdGFydHMgZXZlcnkgc2NyZWVuXG4gICAgLy8gb2YgdGhlIGFwcCBhZ2FpbiB3aGVuIGl0IGlzIGZvbGRlZCwgYW5kIGFuIGFsYXJtIHRoYXQgaXMgYmVpbmcgZWRpdGVkIGlzIGxvc3QuXG4gICAgY29uc3QgbWFpbkFjdGl2aXR5ID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQWN0aXZpdHlPclRocm93KG1hbmlmZXN0KTtcbiAgICBjb25zdCBjaGFuZ2VzID0gbWFpbkFjdGl2aXR5LiRbJ2FuZHJvaWQ6Y29uZmlnQ2hhbmdlcyddPy5zcGxpdCgnfCcpID8/IFtdO1xuICAgIGlmICghY2hhbmdlcy5pbmNsdWRlcygnZGVuc2l0eScpKSB7XG4gICAgICBtYWluQWN0aXZpdHkuJFsnYW5kcm9pZDpjb25maWdDaGFuZ2VzJ10gPSBbLi4uY2hhbmdlcywgJ2RlbnNpdHknXS5qb2luKCd8JykgYXMgYW55O1xuICAgIH1cblxuICAgIEFuZHJvaWRDb25maWcuUGVybWlzc2lvbnMuZW5zdXJlUGVybWlzc2lvbnMobWFuaWZlc3QsIFtcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVVNFX0VYQUNUX0FMQVJNJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uU0NIRURVTEVfRVhBQ1RfQUxBUk0nLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5SRUNFSVZFX0JPT1RfQ09NUExFVEVEJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uRk9SRUdST1VORF9TRVJWSUNFJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uRk9SRUdST1VORF9TRVJWSUNFX01FRElBX1BMQVlCQUNLJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uV0FLRV9MT0NLJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVklCUkFURScsXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlVTRV9GVUxMX1NDUkVFTl9JTlRFTlQnLFxuICAgIF0pO1xuXG4gICAgaWYgKCFtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIpIHtcbiAgICAgIG1haW5BcHBsaWNhdGlvbi5yZWNlaXZlciA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHJlY2VpdmVyRXhpc3RzID0gbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnNvbWUoXG4gICAgICAocjogYW55KSA9PiByLiQ/LlsnYW5kcm9pZDpuYW1lJ10gPT09ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcidcbiAgICApO1xuXG4gICAgaWYgKCFyZWNlaXZlckV4aXN0cykge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyLnB1c2goe1xuICAgICAgICAkOiB7XG4gICAgICAgICAgJ2FuZHJvaWQ6bmFtZSc6ICdleHBvLm1vZHVsZXMuYWxhcm0uQWxhcm1SZWNlaXZlcicsXG4gICAgICAgICAgJ2FuZHJvaWQ6ZW5hYmxlZCc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICd0cnVlJyxcbiAgICAgICAgfSxcbiAgICAgICAgJ2ludGVudC1maWx0ZXInOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbeyAkOiB7ICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFMQVJNX0ZJUkVEJyB9IH1dLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbeyAkOiB7ICdhbmRyb2lkOm5hbWUnOiAnYW5kcm9pZC5pbnRlbnQuYWN0aW9uLkJPT1RfQ09NUExFVEVEJyB9IH1dLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgYWN0aW9uOiBbXG4gICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAkOiB7XG4gICAgICAgICAgICAgICAgICAnYW5kcm9pZDpuYW1lJzpcbiAgICAgICAgICAgICAgICAgICAgJ2FuZHJvaWQuYXBwLmFjdGlvbi5TQ0hFRFVMRV9FWEFDVF9BTEFSTV9QRVJNSVNTSU9OX1NUQVRFX0NIQU5HRUQnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9IGFzIGFueSk7XG4gICAgfVxuXG4gICAgaWYgKCFtYWluQXBwbGljYXRpb24uc2VydmljZSkge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnNlcnZpY2UgPSBbXTtcbiAgICB9XG5cbiAgICBjb25zdCBzZXJ2aWNlRXhpc3RzID0gbWFpbkFwcGxpY2F0aW9uLnNlcnZpY2Uuc29tZShcbiAgICAgIChzOiBhbnkpID0+IHMuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybVNlcnZpY2UnXG4gICAgKTtcblxuICAgIGlmICghc2VydmljZUV4aXN0cykge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnNlcnZpY2UucHVzaCh7XG4gICAgICAgICQ6IHtcbiAgICAgICAgICAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybVNlcnZpY2UnLFxuICAgICAgICAgICdhbmRyb2lkOmZvcmVncm91bmRTZXJ2aWNlVHlwZSc6ICdtZWRpYVBsYXliYWNrJyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICdmYWxzZScsXG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eSkge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5ID0gW107XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZpdHlFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkuc29tZShcbiAgICAgIChhOiBhbnkpID0+IGEuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5J1xuICAgICk7XG5cbiAgICBpZiAoIWFjdGl2aXR5RXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkucHVzaCh7XG4gICAgICAgICQ6IHtcbiAgICAgICAgICAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5JyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICdmYWxzZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6c2hvd1doZW5Mb2NrZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6dHVyblNjcmVlbk9uJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOmV4Y2x1ZGVGcm9tUmVjZW50cyc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDp0YXNrQWZmaW5pdHknOiAnJyxcbiAgICAgICAgICAnYW5kcm9pZDp0aGVtZSc6ICdAYW5kcm9pZDpzdHlsZS9UaGVtZS5UcmFuc2x1Y2VudC5Ob1RpdGxlQmFyJyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIGNvbmZpZyA9IHdpdGhEYW5nZXJvdXNNb2QoY29uZmlnLCBbXG4gICAgJ2FuZHJvaWQnLFxuICAgIChjb25maWcpID0+IHtcbiAgICAgIGlmIChwcm9wcz8uc291bmRzICYmIHByb3BzLnNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG4gICAgICAgIGNvbnN0IGFuZHJvaWRSZXNSYXcgPSBwYXRoLmpvaW4oXG4gICAgICAgICAgY29uZmlnLm1vZFJlcXVlc3QucGxhdGZvcm1Qcm9qZWN0Um9vdCxcbiAgICAgICAgICAnYXBwL3NyYy9tYWluL3Jlcy9yYXcnXG4gICAgICAgICk7XG5cbiAgICAgICAgZnMubWtkaXJTeW5jKGFuZHJvaWRSZXNSYXcsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuXG4gICAgICAgIGZvciAoY29uc3Qgc291bmRQYXRoIG9mIHByb3BzLnNvdW5kcykge1xuICAgICAgICAgIGNvbnN0IGFic29sdXRlU291bmRQYXRoID0gcGF0aC5yZXNvbHZlKHByb2plY3RSb290LCBzb3VuZFBhdGgpO1xuXG4gICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgICAvLyBSZXNvdXJjZSBuYW1lcyBhbGxvdyBubyBjYXBpdGFscyBvciBoeXBoZW5zLiBBbGFybVNlcnZpY2UuZ2V0U291bmRVcmkgZG9lcyB0aGUgc2FtZS5cbiAgICAgICAgICAgIGNvbnN0IGZpbGVOYW1lID0gcGF0aC5iYXNlbmFtZShhYnNvbHV0ZVNvdW5kUGF0aCkudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC8tL2csICdfJyk7XG4gICAgICAgICAgICBjb25zdCBkZXN0UGF0aCA9IHBhdGguam9pbihhbmRyb2lkUmVzUmF3LCBmaWxlTmFtZSk7XG4gICAgICAgICAgICBmcy5jb3B5RmlsZVN5bmMoYWJzb2x1dGVTb3VuZFBhdGgsIGRlc3RQYXRoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGNvbmZpZztcbiAgICB9LFxuICBdKTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==