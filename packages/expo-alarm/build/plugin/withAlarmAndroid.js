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
                },
                'intent-filter': [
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
                    'android:foregroundServiceType': 'systemExempted',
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUM3QixxQ0FBeUM7QUFHbEMsTUFBTSxnQkFBZ0IsR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDcEYsTUFBTSxHQUFHLElBQUEsb0NBQW1CLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDOUMsTUFBTSxRQUFRLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUNuQyxNQUFNLGVBQWUsR0FBRyw4QkFBYSxDQUFDLFFBQVEsQ0FBQyx5QkFBeUIsQ0FBQyxRQUFRLENBQUMsQ0FBQztRQUVuRixnR0FBZ0c7UUFDaEcsaUZBQWlGO1FBQ2pGLE1BQU0sWUFBWSxHQUFHLDhCQUFhLENBQUMsUUFBUSxDQUFDLHNCQUFzQixDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzdFLE1BQU0sT0FBTyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsdUJBQXVCLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzFFLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7WUFDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxHQUFHLENBQUMsR0FBRyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBUSxDQUFDO1FBQ3JGLENBQUM7UUFFRCw4QkFBYSxDQUFDLFdBQVcsQ0FBQyxpQkFBaUIsQ0FBQyxRQUFRLEVBQUU7WUFDcEQsb0NBQW9DO1lBQ3BDLHlDQUF5QztZQUN6QywyQ0FBMkM7WUFDM0MsdUNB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QUFLLENBQUMsQ0FBQztZQUNwQyxJQUFJLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7Z0JBQ3RCLE1BQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxDQUFDO2dCQUNsRCxNQUFNLGFBQWEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUM3QixNQUFNLENBQUMsVUFBVSxDQUFDLG1CQUFtQixFQUNyQyxzQkFBc0IsQ0FDdkIsQ0FBQztnQkFFRixFQUFFLENBQUMsU0FBUyxDQUFDLGFBQWEsRUFBRSxFQUFFLFNBQVMsRUFBRSxJQUFJLEVBQUUsQ0FBQyxDQUFDO2dCQUVqRCxLQUFLLE1BQU0sRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLElBQUksTUFBTSxFQUFFLENBQUM7b0JBQ3RDLE1BQU0saUJBQWlCLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUM7b0JBRTVELElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLENBQUM7d0JBQ3JDLG1GQUFtRjt3QkFDbkYsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFdBQVcsRUFBRSxDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLENBQUM7d0JBQ3ZELE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsYUFBYSxFQUFFLFFBQVEsQ0FBQyxDQUFDO3dCQUNwRCxFQUFFLENBQUMsWUFBWSxDQUFDLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxDQUFDO29CQUMvQyxDQUFDO2dCQUNILENBQUM7WUFDSCxDQUFDO1lBRUQsT0FBTyxNQUFNLENBQUM7UUFDaEIsQ0FBQztLQUNGLENBQUMsQ0FBQztJQUVILE9BQU8sTUFBTSxDQUFDO0FBQ2hCLENBQUMsQ0FBQztBQXRJVyxRQUFBLGdCQUFnQixvQkFzSTNCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29uZmlnUGx1Z2luLFxuICB3aXRoQW5kcm9pZE1hbmlmZXN0LFxuICB3aXRoRGFuZ2Vyb3VzTW9kLFxuICBBbmRyb2lkQ29uZmlnLFxufSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBidW5kbGVkU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5leHBvcnQgY29uc3Qgd2l0aEFsYXJtQW5kcm9pZDogQ29uZmlnUGx1Z2luPEV4cG9BbGFybVBsdWdpblByb3BzPiA9IChjb25maWcsIHByb3BzKSA9PiB7XG4gIGNvbmZpZyA9IHdpdGhBbmRyb2lkTWFuaWZlc3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgbWFuaWZlc3QgPSBjb25maWcubW9kUmVzdWx0cztcbiAgICBjb25zdCBtYWluQXBwbGljYXRpb24gPSBBbmRyb2lkQ29uZmlnLk1hbmlmZXN0LmdldE1haW5BcHBsaWNhdGlvbk9yVGhyb3cobWFuaWZlc3QpO1xuXG4gICAgLy8gU29tZSBmb2xkYWJsZXMgaGF2ZSBhbm90aGVyIGRlbnNpdHkgb24gZWFjaCBzY3JlZW4uIFdpdGhvdXQgdGhpcywgQW5kcm9pZCBzdGFydHMgZXZlcnkgc2NyZWVuXG4gICAgLy8gb2YgdGhlIGFwcCBhZ2FpbiB3aGVuIGl0IGlzIGZvbGRlZCwgYW5kIGFuIGFsYXJtIHRoYXQgaXMgYmVpbmcgZWRpdGVkIGlzIGxvc3QuXG4gICAgY29uc3QgbWFpbkFjdGl2aXR5ID0gQW5kcm9pZENvbmZpZy5NYW5pZmVzdC5nZXRNYWluQWN0aXZpdHlPclRocm93KG1hbmlmZXN0KTtcbiAgICBjb25zdCBjaGFuZ2VzID0gbWFpbkFjdGl2aXR5LiRbJ2FuZHJvaWQ6Y29uZmlnQ2hhbmdlcyddPy5zcGxpdCgnfCcpID8/IFtdO1xuICAgIGlmICghY2hhbmdlcy5pbmNsdWRlcygnZGVuc2l0eScpKSB7XG4gICAgICBtYWluQWN0aXZpdHkuJFsnYW5kcm9pZDpjb25maWdDaGFuZ2VzJ10gPSBbLi4uY2hhbmdlcywgJ2RlbnNpdHknXS5qb2luKCd8JykgYXMgYW55O1xuICAgIH1cblxuICAgIEFuZHJvaWRDb25maWcuUGVybWlzc2lvbnMuZW5zdXJlUGVybWlzc2lvbnMobWFuaWZlc3QsIFtcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVVNFX0VYQUNUX0FMQVJNJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uU0NIRURVTEVfRVhBQ1RfQUxBUk0nLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5SRUNFSVZFX0JPT1RfQ09NUExFVEVEJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uRk9SRUdST1VORF9TRVJWSUNFJyxcbiAgICAgIC8vIE1lYW50IGZvciBhcHBzIHRoYXQgc2V0IGV4YWN0IGFsYXJtcy4gT3RoZXIga2luZHMgbWF5IG5vdCBzdGFydCBhZnRlciBhIHJlc3RhcnQuXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLkZPUkVHUk9VTkRfU0VSVklDRV9TWVNURU1fRVhFTVBURUQnLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5XQUtFX0xPQ0snLFxuICAgICAgJ2FuZHJvaWQucGVybWlzc2lvbi5WSUJSQVRFJyxcbiAgICAgICdhbmRyb2lkLnBlcm1pc3Npb24uVVNFX0ZVTExfU0NSRUVOX0lOVEVOVCcsXG4gICAgICAvLyBXaXRob3V0IGl0LCBBbmRyb2lkIDEzIGFuZCBsYXRlciBzaG93IG5laXRoZXIgdGhlIG5vdGlmaWNhdGlvbiBub3IgdGhlIHJpbmdpbmcgc2NyZWVuXG4gICAgICAnYW5kcm9pZC5wZXJtaXNzaW9uLlBPU1RfTk9USUZJQ0FUSU9OUycsXG4gICAgXSk7XG5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5yZWNlaXZlcikge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLnJlY2VpdmVyID0gW107XG4gICAgfVxuXG4gICAgY29uc3QgcmVjZWl2ZXJFeGlzdHMgPSBtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIuc29tZShcbiAgICAgIChyOiBhbnkpID0+IHIuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybVJlY2VpdmVyJ1xuICAgICk7XG5cbiAgICBpZiAoIXJlY2VpdmVyRXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24ucmVjZWl2ZXIucHVzaCh7XG4gICAgICAgICQ6IHtcbiAgICAgICAgICAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybVJlY2VpdmVyJyxcbiAgICAgICAgICAnYW5kcm9pZDplbmFibGVkJzogJ3RydWUnLFxuICAgICAgICAgIC8vIEFuZHJvaWQgaXRzZWxmIGNhbiBzdGlsbCBjYWxsIGl0XG4gICAgICAgICAgJ2FuZHJvaWQ6ZXhwb3J0ZWQnOiAnZmFsc2UnLFxuICAgICAgICB9LFxuICAgICAgICAnaW50ZW50LWZpbHRlcic6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBhY3Rpb246IFt7ICQ6IHsgJ2FuZHJvaWQ6bmFtZSc6ICdhbmRyb2lkLmludGVudC5hY3Rpb24uQk9PVF9DT01QTEVURUQnIH0gfV0sXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBhY3Rpb246IFtcbiAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICQ6IHtcbiAgICAgICAgICAgICAgICAgICdhbmRyb2lkOm5hbWUnOlxuICAgICAgICAgICAgICAgICAgICAnYW5kcm9pZC5hcHAuYWN0aW9uLlNDSEVEVUxFX0VYQUNUX0FMQVJNX1BFUk1JU1NJT05fU1RBVEVfQ0hBTkdFRCcsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0gYXMgYW55KTtcbiAgICB9XG5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5zZXJ2aWNlKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZSA9IFtdO1xuICAgIH1cblxuICAgIGNvbnN0IHNlcnZpY2VFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uc2VydmljZS5zb21lKFxuICAgICAgKHM6IGFueSkgPT4gcy4kPy5bJ2FuZHJvaWQ6bmFtZSddID09PSAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZSdcbiAgICApO1xuXG4gICAgaWYgKCFzZXJ2aWNlRXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uc2VydmljZS5wdXNoKHtcbiAgICAgICAgJDoge1xuICAgICAgICAgICdhbmRyb2lkOm5hbWUnOiAnZXhwby5tb2R1bGVzLmFsYXJtLkFsYXJtU2VydmljZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6Zm9yZWdyb3VuZFNlcnZpY2VUeXBlJzogJ3N5c3RlbUV4ZW1wdGVkJyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICdmYWxzZScsXG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoIW1haW5BcHBsaWNhdGlvbi5hY3Rpdml0eSkge1xuICAgICAgbWFpbkFwcGxpY2F0aW9uLmFjdGl2aXR5ID0gW107XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZpdHlFeGlzdHMgPSBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkuc29tZShcbiAgICAgIChhOiBhbnkpID0+IGEuJD8uWydhbmRyb2lkOm5hbWUnXSA9PT0gJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5J1xuICAgICk7XG5cbiAgICBpZiAoIWFjdGl2aXR5RXhpc3RzKSB7XG4gICAgICBtYWluQXBwbGljYXRpb24uYWN0aXZpdHkucHVzaCh7XG4gICAgICAgICQ6IHtcbiAgICAgICAgICAnYW5kcm9pZDpuYW1lJzogJ2V4cG8ubW9kdWxlcy5hbGFybS5BbGFybUFjdGl2aXR5JyxcbiAgICAgICAgICAnYW5kcm9pZDpleHBvcnRlZCc6ICdmYWxzZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6c2hvd1doZW5Mb2NrZWQnOiAndHJ1ZScsXG4gICAgICAgICAgJ2FuZHJvaWQ6dHVyblNjcmVlbk9uJzogJ3RydWUnLFxuICAgICAgICAgICdhbmRyb2lkOmV4Y2x1ZGVGcm9tUmVjZW50cyc6ICd0cnVlJyxcbiAgICAgICAgICAnYW5kcm9pZDp0YXNrQWZmaW5pdHknOiAnJyxcbiAgICAgICAgICAnYW5kcm9pZDp0aGVtZSc6ICdAYW5kcm9pZDpzdHlsZS9UaGVtZS5UcmFuc2x1Y2VudC5Ob1RpdGxlQmFyJyxcbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIGNvbmZpZyA9IHdpdGhEYW5nZXJvdXNNb2QoY29uZmlnLCBbXG4gICAgJ2FuZHJvaWQnLFxuICAgIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IHNvdW5kcyA9IGJ1bmRsZWRTb3VuZHMocHJvcHMpO1xuICAgICAgaWYgKHNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG4gICAgICAgIGNvbnN0IGFuZHJvaWRSZXNSYXcgPSBwYXRoLmpvaW4oXG4gICAgICAgICAgY29uZmlnLm1vZFJlcXVlc3QucGxhdGZvcm1Qcm9qZWN0Um9vdCxcbiAgICAgICAgICAnYXBwL3NyYy9tYWluL3Jlcy9yYXcnXG4gICAgICAgICk7XG5cbiAgICAgICAgZnMubWtkaXJTeW5jKGFuZHJvaWRSZXNSYXcsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuXG4gICAgICAgIGZvciAoY29uc3QgeyBzb3VyY2UsIG5hbWUgfSBvZiBzb3VuZHMpIHtcbiAgICAgICAgICBjb25zdCBhYnNvbHV0ZVNvdW5kUGF0aCA9IHBhdGgucmVzb2x2ZShwcm9qZWN0Um9vdCwgc291cmNlKTtcblxuICAgICAgICAgIGlmIChmcy5leGlzdHNTeW5jKGFic29sdXRlU291bmRQYXRoKSkge1xuICAgICAgICAgICAgLy8gUmVzb3VyY2UgbmFtZXMgYWxsb3cgbm8gY2FwaXRhbHMgb3IgaHlwaGVucy4gQWxhcm1QbGF5ZXIuc291bmRVcmkgZG9lcyB0aGUgc2FtZS5cbiAgICAgICAgICAgIGNvbnN0IGZpbGVOYW1lID0gbmFtZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2UoLy0vZywgJ18nKTtcbiAgICAgICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKGFuZHJvaWRSZXNSYXcsIGZpbGVOYW1lKTtcbiAgICAgICAgICAgIGZzLmNvcHlGaWxlU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCwgZGVzdFBhdGgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0sXG4gIF0pO1xuXG4gIHJldHVybiBjb25maWc7XG59O1xuIl19