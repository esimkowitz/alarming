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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtQW5kcm9pZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3BsdWdpbi9zcmMvd2l0aEFsYXJtQW5kcm9pZC50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQSx3REFLNkI7QUFDN0IsdUNBQXlCO0FBQ3pCLDJDQUE2QjtBQUM3QixxQ0FBeUM7QUFHekMseUdBQXlHO0FBQ2xHLE1BQU0sZ0JBQWdCLEdBQXVDLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxFQUFFO0lBQ3BGLE1BQU0sR0FBRyxJQUFBLG9DQUFtQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQzlDLGdHQUFnRztRQUNoRyxpRkFBaUY7UUFDakYsTUFBTSxZQUFZLEdBQUcsOEJBQWEsQ0FBQyxRQUFRLENBQUMsc0JBQXNCLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxDQUFDO1FBQ3RGLE1BQU0sT0FBTyxHQUFHLFlBQVksQ0FBQyxDQUFDLENBQUMsdUJBQXVCLENBQUMsRUFBRSxLQUFLLENBQUMsR0FBRyxDQUFDLElBQUksRUFBRSxDQUFDO1FBQzFFLElBQUksQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUM7WUFDakMsWUFBWSxDQUFDLENBQUMsQ0FBQyx1QkFBdUIsQ0FBQyxHQUFHLENBQUMsR0FBRyxPQUFPLEVBQUUsU0FBUyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBUSxDQUFDO1FBQ3JGLENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE1BQU0sR0FBRyxJQUFBLGlDQUFnQixFQUFDLE1BQU0sRUFBRTtRQUNoQyxTQUFTO1FBQ1QsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUNULE1BQU0sTUFBTSxHQUFHLElBQUEsc0JBQWEsRUFBQyxLQUFLLENBQUMsQ0FBQztZQUNwQyxJQUFJLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7Z0JBQ3RCLE1BQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxDQUFDO2dCQUNsRCxNQUFNLGFBQWEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUM3QixNQUFNLENBQUMsVUFBVSxDQUFDLG1CQUFtQixFQUNyQyxzQkFBc0IsQ0FDdkIsQ0FBQztnQkFFRixFQUFFLENBQUMsU0FBUyxDQUFDLGFBQWEsRUFBRSxFQUFFLFNBQVMsRUFBRSxJQUFJLEVBQUUsQ0FBQyxDQUFDO2dCQUVqRCxLQUFLLE1BQU0sRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLElBQUksTUFBTSxFQUFFLENBQUM7b0JBQ3RDLE1BQU0saUJBQWlCLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUM7b0JBRTVELElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLENBQUM7d0JBQ3JDLG1GQUFtRjt3QkFDbkYsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFdBQVcsRUFBRSxDQUFDLE9BQU8sQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLENBQUM7d0JBQ3ZELE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsYUFBYSxFQUFFLFFBQVEsQ0FBQyxDQUFDO3dCQUNwRCxFQUFFLENBQUMsWUFBWSxDQUFDLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxDQUFDO29CQUMvQyxDQUFDO2dCQUNILENBQUM7WUFDSCxDQUFDO1lBRUQsT0FBTyxNQUFNLENBQUM7UUFDaEIsQ0FBQztLQUNGLENBQUMsQ0FBQztJQUVILE9BQU8sTUFBTSxDQUFDO0FBQ2hCLENBQUMsQ0FBQztBQTNDVyxRQUFBLGdCQUFnQixvQkEyQzNCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29uZmlnUGx1Z2luLFxuICB3aXRoQW5kcm9pZE1hbmlmZXN0LFxuICB3aXRoRGFuZ2Vyb3VzTW9kLFxuICBBbmRyb2lkQ29uZmlnLFxufSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBidW5kbGVkU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG4vKiogVGhlIGxpYnJhcnkncyBvd24gYEFuZHJvaWRNYW5pZmVzdC54bWxgIGhhcyB0aGUgcmVzdDogcGVybWlzc2lvbnMsIHJlY2VpdmVyLCBzZXJ2aWNlIGFuZCBhY3Rpdml0eS4gKi9cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1BbmRyb2lkOiBDb25maWdQbHVnaW48RXhwb0FsYXJtUGx1Z2luUHJvcHM+ID0gKGNvbmZpZywgcHJvcHMpID0+IHtcbiAgY29uZmlnID0gd2l0aEFuZHJvaWRNYW5pZmVzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAvLyBTb21lIGZvbGRhYmxlcyBoYXZlIGFub3RoZXIgZGVuc2l0eSBvbiBlYWNoIHNjcmVlbi4gV2l0aG91dCB0aGlzLCBBbmRyb2lkIHN0YXJ0cyBldmVyeSBzY3JlZW5cbiAgICAvLyBvZiB0aGUgYXBwIGFnYWluIHdoZW4gaXQgaXMgZm9sZGVkLCBhbmQgYW4gYWxhcm0gdGhhdCBpcyBiZWluZyBlZGl0ZWQgaXMgbG9zdC5cbiAgICBjb25zdCBtYWluQWN0aXZpdHkgPSBBbmRyb2lkQ29uZmlnLk1hbmlmZXN0LmdldE1haW5BY3Rpdml0eU9yVGhyb3coY29uZmlnLm1vZFJlc3VsdHMpO1xuICAgIGNvbnN0IGNoYW5nZXMgPSBtYWluQWN0aXZpdHkuJFsnYW5kcm9pZDpjb25maWdDaGFuZ2VzJ10/LnNwbGl0KCd8JykgPz8gW107XG4gICAgaWYgKCFjaGFuZ2VzLmluY2x1ZGVzKCdkZW5zaXR5JykpIHtcbiAgICAgIG1haW5BY3Rpdml0eS4kWydhbmRyb2lkOmNvbmZpZ0NoYW5nZXMnXSA9IFsuLi5jaGFuZ2VzLCAnZGVuc2l0eSddLmpvaW4oJ3wnKSBhcyBhbnk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgY29uZmlnID0gd2l0aERhbmdlcm91c01vZChjb25maWcsIFtcbiAgICAnYW5kcm9pZCcsXG4gICAgKGNvbmZpZykgPT4ge1xuICAgICAgY29uc3Qgc291bmRzID0gYnVuZGxlZFNvdW5kcyhwcm9wcyk7XG4gICAgICBpZiAoc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgcHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0Um9vdDtcbiAgICAgICAgY29uc3QgYW5kcm9pZFJlc1JhdyA9IHBhdGguam9pbihcbiAgICAgICAgICBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290LFxuICAgICAgICAgICdhcHAvc3JjL21haW4vcmVzL3JhdydcbiAgICAgICAgKTtcblxuICAgICAgICBmcy5ta2RpclN5bmMoYW5kcm9pZFJlc1JhdywgeyByZWN1cnNpdmU6IHRydWUgfSk7XG5cbiAgICAgICAgZm9yIChjb25zdCB7IHNvdXJjZSwgbmFtZSB9IG9mIHNvdW5kcykge1xuICAgICAgICAgIGNvbnN0IGFic29sdXRlU291bmRQYXRoID0gcGF0aC5yZXNvbHZlKHByb2plY3RSb290LCBzb3VyY2UpO1xuXG4gICAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgICAvLyBSZXNvdXJjZSBuYW1lcyBhbGxvdyBubyBjYXBpdGFscyBvciBoeXBoZW5zLiBBbGFybVBsYXllci5zb3VuZFVyaSBkb2VzIHRoZSBzYW1lLlxuICAgICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBuYW1lLnRvTG93ZXJDYXNlKCkucmVwbGFjZSgvLS9nLCAnXycpO1xuICAgICAgICAgICAgY29uc3QgZGVzdFBhdGggPSBwYXRoLmpvaW4oYW5kcm9pZFJlc1JhdywgZmlsZU5hbWUpO1xuICAgICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBjb25maWc7XG4gICAgfSxcbiAgXSk7XG5cbiAgcmV0dXJuIGNvbmZpZztcbn07XG4iXX0=