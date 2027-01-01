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
/** The library's own `AndroidManifest.xml` has the rest: permissions, receiver, service and activity. */
const withAlarmAndroid = (config, props) => {
    config = (0, config_plugins_1.withAndroidManifest)(config, (config) => {
        // Some foldables have another density on each screen. Without this, Android starts every screen
        // of the app again when it is folded, and an alarm that is being edited is lost.
        const mainActivity = config_plugins_1.AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
        const changes = mainActivity.$['android:configChanges']?.split('|') ?? [];
        if (!changes.includes('density')) {
            mainActivity.$['android:configChanges'] = [...changes, 'density'].join('|');
        }
        return config;
    });
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (config) => {
            const sounds = (0, sounds_1.existingSounds)(props, config.modRequest.projectRoot);
            if (sounds.length > 0) {
                const androidResRaw = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/raw');
                fs.mkdirSync(androidResRaw, { recursive: true });
                for (const { source, name } of sounds) {
                    // Resource names allow no capitals or hyphens. AlarmPlayer.soundUri does the same.
                    const fileName = name.toLowerCase().replace(/-/g, '_');
                    fs.copyFileSync(source, path.join(androidResRaw, fileName));
                }
            }
            return config;
        },
    ]);
    return config;
};
exports.withAlarmAndroid = withAlarmAndroid;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUM3QixxQ0FBMEM7QUFHMUMseUdBQXlHO0FBQ2xHLE1BQU0sZ0JBQWdCLEdBQXVDLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxFQUFFO0lBQ3BGLE1BQU0sR0FBRyxJQUFBLG9DQUFtQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQzlDLGdHQUFnRztRQUNoRyxpRkFBaUY7UUFDakYsTUFBTSxZQUFZLEdBQUcsOEJBQWEsQ0FBQyxRQUFRLENBQUMsc0JBQXNCLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxDQUFDO1FBQ3RGLE1BQU0sT0FBTyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsdUJBQXVCLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzFFLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7WUFDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxHQUFHLENBQUMsR0FBRyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBUSxDQUFDO1FBQ3JGLENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE1BQU0sR0FBRyxJQUFBLGlDQUFnQixFQUFDLE1BQU0sRUFBRTtRQUNoQyxTQUFTO1FBQ1QsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUNULE1BQU0sTUFBTSxHQUFHLElBQUEsdUJBQWMsRUFBQyxLQUFLLEVBQUUsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLENBQUMsQ0FBQztZQUNwRSxJQUFJLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7Z0JBQ3RCLE1BQU0sYUFBYSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQzdCLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLEVBQ3JDLHNCQUFzQixDQUN2QixDQUFDO2dCQUVGLEVBQUUsQ0FBQyxTQUFTLENBQUMsYUFBYSxFQUFFLEVBQUUsU0FBUyxFQUFFLElBQUksRUFBRSxDQUFDLENBQUM7Z0JBRWpELEtBQUssTUFBTSxFQUFFLE1BQU0sRUFBRSxJQUFJLEVBQUUsSUFBSSxNQUFNLEVBQUUsQ0FBQztvQkFDdEMsbUZBQW1GO29CQUNuRixNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsV0FBVyxFQUFFLENBQUMsT0FBTyxDQUFDLElBQUksRUFBRSxHQUFHLENBQUMsQ0FBQztvQkFDdkQsRUFBRSxDQUFDLFlBQVksQ0FBQyxNQUFNLEVBQUUsSUFBSSxDQUFDLElBQUksQ0FBQyxhQUFhLEVBQUUsUUFBUSxDQUFDLENBQUMsQ0FBQztnQkFDOUQsQ0FBQztZQUNILENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDO0tBQ0YsQ0FBQyxDQUFDO0lBRUgsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyxDQUFDO0FBckNXLFFBQUEsZ0JBQWdCLG9CQXFDM0IiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhBbmRyb2lkTWFuaWZlc3QsXG4gIHdpdGhEYW5nZXJvdXNNb2QsXG4gIEFuZHJvaWRDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IGV4aXN0aW5nU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG4vKiogVGhlIGxpYnJhcnkncyBvd24gYEFuZHJvaWRNYW5pZmVzdC54bWxgIGhhcyB0aGUgcmVzdDogcGVybWlzc2lvbnMsIHJlY2VpdmVyLCBzZXJ2aWNlIGFuZCBhY3Rpdml0eS4gKi9cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1BbmRyb2lkOiBDb25maWdQbHVnaW48RXhwb0FsYXJtUGx1Z2luUHJvcHM+ID0gKGNvbmZpZywgcHJvcHMpID0+IHtcbiAgY29uZmlnID0gd2l0aEFuZHJvaWRNYW5pZmVzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAvLyBTb21lIGZvbGRhYmxlcyBoYXZlIGFub3RoZXIgZGVuc2l0eSBvbiBlYWNoIHNjcmVlbi4gV2l0aG91dCB0aGlzLCBBbmRyb2lkIHN0YXJ0cyBldmVyeSBzY3JlZW5cbiAgICAvLyBvZiB0aGUgYXBwIGFnYWluIHdoZW4gaXQgaXMgZm9sZGVkLCBhbmQgYW4gYWxhcm0gdGhhdCBpcyBiZWluZyBlZGl0ZWQgaXMgbG9zdC5cbiAgICBjb25zdCBtYWluQWN0aXZpdHkgPSBBbmRyb2lkQ29uZmlnLk1hbmlmZXN0LmdldE1haW5BY3Rpdml0eU9yVGhyb3coY29uZmlnLm1vZFJlc3VsdHMpO1xuICAgIGNvbnN0IGNoYW5nZXMgPSBtYWluQWN0aXZpdHkuJFsnYW5kcm9pZDpjb25maWdDaGFuZ2VzJ10/LnNwbGl0KCd8JykgPz8gW107XG4gICAgaWYgKCFjaGFuZ2VzLmluY2x1ZGVzKCdkZW5zaXR5JykpIHtcbiAgICAgIG1haW5BY3Rpdml0eS4kWydhbmRyb2lkOmNvbmZpZ0NoYW5nZXMnXSA9IFsuLi5jaGFuZ2VzLCAnZGVuc2l0eSddLmpvaW4oJ3wnKSBhcyBhbnk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgY29uZmlnID0gd2l0aERhbmdlcm91c01vZChjb25maWcsIFtcbiAgICAnYW5kcm9pZCcsXG4gICAgKGNvbmZpZykgPT4ge1xuICAgICAgY29uc3Qgc291bmRzID0gZXhpc3RpbmdTb3VuZHMocHJvcHMsIGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290KTtcbiAgICAgIGlmIChzb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBhbmRyb2lkUmVzUmF3ID0gcGF0aC5qb2luKFxuICAgICAgICAgIGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsXG4gICAgICAgICAgJ2FwcC9zcmMvbWFpbi9yZXMvcmF3J1xuICAgICAgICApO1xuXG4gICAgICAgIGZzLm1rZGlyU3luYyhhbmRyb2lkUmVzUmF3LCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcblxuICAgICAgICBmb3IgKGNvbnN0IHsgc291cmNlLCBuYW1lIH0gb2Ygc291bmRzKSB7XG4gICAgICAgICAgLy8gUmVzb3VyY2UgbmFtZXMgYWxsb3cgbm8gY2FwaXRhbHMgb3IgaHlwaGVucy4gQWxhcm1QbGF5ZXIuc291bmRVcmkgZG9lcyB0aGUgc2FtZS5cbiAgICAgICAgICBjb25zdCBmaWxlTmFtZSA9IG5hbWUudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC8tL2csICdfJyk7XG4gICAgICAgICAgZnMuY29weUZpbGVTeW5jKHNvdXJjZSwgcGF0aC5qb2luKGFuZHJvaWRSZXNSYXcsIGZpbGVOYW1lKSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGNvbmZpZztcbiAgICB9LFxuICBdKTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==