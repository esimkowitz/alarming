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
exports.withAlarmShortcuts = exports.targetName = void 0;
exports.addShortcutsHook = addShortcutsHook;
const config_plugins_1 = require("expo/config-plugins");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const SOURCE = path.resolve(__dirname, '../../ios/AppTarget/AlarmShortcuts.swift');
const HOOK = 'AlarmShortcutsHook.register { AlarmShortcuts.updateAppShortcutParameters() }';
/** The line that ends the app's start, with its indentation */
const START = /^([ \t]*)return super\.application\(application, didFinishLaunchingWithOptions: launchOptions\)/m;
/** The app's own folder and group in the Xcode project. */
const targetName = (projectName) => projectName || 'Alarming';
exports.targetName = targetName;
function addShortcutsHook(delegate) {
    if (delegate.includes(HOOK))
        return delegate;
    if (!START.test(delegate)) {
        throw new Error('expo-alarm: AppDelegate has changed, so the Siri shortcuts cannot be added');
    }
    return `internal import ExpoAlarm\n${delegate}`.replace(START, `$1${HOOK}\n$&`);
}
/** Puts the list of Siri phrases into the app itself, which is the only place iOS reads it from. */
const withAlarmShortcuts = (config) => {
    config = (0, config_plugins_1.withAppDelegate)(config, (config) => {
        config.modResults.contents = addShortcutsHook(config.modResults.contents);
        return config;
    });
    return (0, config_plugins_1.withXcodeProject)(config, (config) => {
        const target = (0, exports.targetName)(config.modRequest.projectName);
        const filepath = `${target}/${path.basename(SOURCE)}`;
        fs.copyFileSync(SOURCE, path.join(config.modRequest.platformProjectRoot, filepath));
        if (!config.modResults.hasFile(filepath)) {
            config_plugins_1.IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
                filepath,
                groupName: target,
                project: config.modResults,
            });
        }
        return config;
    });
};
exports.withAlarmShortcuts = withAlarmShortcuts;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtU2hvcnRjdXRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1TaG9ydGN1dHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBYUEsNENBTUM7QUFuQkQsd0RBQWlHO0FBQ2pHLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFFN0IsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxTQUFTLEVBQUUsMENBQTBDLENBQUMsQ0FBQztBQUNuRixNQUFNLElBQUksR0FBRyw4RUFBOEUsQ0FBQztBQUM1RiwrREFBK0Q7QUFDL0QsTUFBTSxLQUFLLEdBQ1Qsa0dBQWtHLENBQUM7QUFFckcsMkRBQTJEO0FBQ3BELE1BQU0sVUFBVSxHQUFHLENBQUMsV0FBb0IsRUFBRSxFQUFFLENBQUMsV0FBVyxJQUFJLFVBQVUsQ0FBQztBQUFqRSxRQUFBLFVBQVUsY0FBdUQ7QUFFOUUsU0FBZ0IsZ0JBQWdCLENBQUMsUUFBZ0I7SUFDL0MsSUFBSSxRQUFRLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQztRQUFFLE9BQU8sUUFBUSxDQUFDO0lBQzdDLElBQUksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxFQUFFLENBQUM7UUFDMUIsTUFBTSxJQUFJLEtBQUssQ0FBQyw0RUFBNEUsQ0FBQyxDQUFDO0lBQ2hHLENBQUM7SUFDRCxPQUFPLDhCQUE4QixRQUFRLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEtBQUssSUFBSSxNQUFNLENBQUMsQ0FBQztBQUNsRixDQUFDO0FBRUQsb0dBQW9HO0FBQzdGLE1BQU0sa0JBQWtCLEdBQWlCLENBQUMsTUFBTSxFQUFFLEVBQUU7SUFDekQsTUFBTSxHQUFHLElBQUEsZ0NBQWUsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUMxQyxNQUFNLENBQUMsVUFBVSxDQUFDLFFBQVEsR0FBRyxnQkFBZ0IsQ0FBQyxNQUFNLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzFFLE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsT0FBTyxJQUFBLGlDQUFnQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ3pDLE1BQU0sTUFBTSxHQUFHLElBQUEsa0JBQVUsRUFBQyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQyxDQUFDO1FBQ3pELE1BQU0sUUFBUSxHQUFHLEdBQUcsTUFBTSxJQUFJLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLEVBQUUsQ0FBQztRQUN0RCxFQUFFLENBQUMsWUFBWSxDQUFDLE1BQU0sRUFBRSxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLEVBQUUsUUFBUSxDQUFDLENBQUMsQ0FBQztRQUNwRixJQUFJLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUSxDQUFDLEVBQUUsQ0FBQztZQUN6QywwQkFBUyxDQUFDLFVBQVUsQ0FBQyx5QkFBeUIsQ0FBQztnQkFDN0MsUUFBUTtnQkFDUixTQUFTLEVBQUUsTUFBTTtnQkFDakIsT0FBTyxFQUFFLE1BQU0sQ0FBQyxVQUFVO2FBQzNCLENBQUMsQ0FBQztRQUNMLENBQUM7UUFDRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztBQUNMLENBQUMsQ0FBQztBQW5CVyxRQUFBLGtCQUFrQixzQkFtQjdCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQ29uZmlnUGx1Z2luLCBJT1NDb25maWcsIHdpdGhBcHBEZWxlZ2F0ZSwgd2l0aFhjb2RlUHJvamVjdCB9IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcblxuY29uc3QgU09VUkNFID0gcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJy4uLy4uL2lvcy9BcHBUYXJnZXQvQWxhcm1TaG9ydGN1dHMuc3dpZnQnKTtcbmNvbnN0IEhPT0sgPSAnQWxhcm1TaG9ydGN1dHNIb29rLnJlZ2lzdGVyIHsgQWxhcm1TaG9ydGN1dHMudXBkYXRlQXBwU2hvcnRjdXRQYXJhbWV0ZXJzKCkgfSc7XG4vKiogVGhlIGxpbmUgdGhhdCBlbmRzIHRoZSBhcHAncyBzdGFydCwgd2l0aCBpdHMgaW5kZW50YXRpb24gKi9cbmNvbnN0IFNUQVJUID1cbiAgL14oWyBcXHRdKilyZXR1cm4gc3VwZXJcXC5hcHBsaWNhdGlvblxcKGFwcGxpY2F0aW9uLCBkaWRGaW5pc2hMYXVuY2hpbmdXaXRoT3B0aW9uczogbGF1bmNoT3B0aW9uc1xcKS9tO1xuXG4vKiogVGhlIGFwcCdzIG93biBmb2xkZXIgYW5kIGdyb3VwIGluIHRoZSBYY29kZSBwcm9qZWN0LiAqL1xuZXhwb3J0IGNvbnN0IHRhcmdldE5hbWUgPSAocHJvamVjdE5hbWU/OiBzdHJpbmcpID0+IHByb2plY3ROYW1lIHx8ICdBbGFybWluZyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBhZGRTaG9ydGN1dHNIb29rKGRlbGVnYXRlOiBzdHJpbmcpOiBzdHJpbmcge1xuICBpZiAoZGVsZWdhdGUuaW5jbHVkZXMoSE9PSykpIHJldHVybiBkZWxlZ2F0ZTtcbiAgaWYgKCFTVEFSVC50ZXN0KGRlbGVnYXRlKSkge1xuICAgIHRocm93IG5ldyBFcnJvcignZXhwby1hbGFybTogQXBwRGVsZWdhdGUgaGFzIGNoYW5nZWQsIHNvIHRoZSBTaXJpIHNob3J0Y3V0cyBjYW5ub3QgYmUgYWRkZWQnKTtcbiAgfVxuICByZXR1cm4gYGludGVybmFsIGltcG9ydCBFeHBvQWxhcm1cXG4ke2RlbGVnYXRlfWAucmVwbGFjZShTVEFSVCwgYCQxJHtIT09LfVxcbiQmYCk7XG59XG5cbi8qKiBQdXRzIHRoZSBsaXN0IG9mIFNpcmkgcGhyYXNlcyBpbnRvIHRoZSBhcHAgaXRzZWxmLCB3aGljaCBpcyB0aGUgb25seSBwbGFjZSBpT1MgcmVhZHMgaXQgZnJvbS4gKi9cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1TaG9ydGN1dHM6IENvbmZpZ1BsdWdpbiA9IChjb25maWcpID0+IHtcbiAgY29uZmlnID0gd2l0aEFwcERlbGVnYXRlKGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLmNvbnRlbnRzID0gYWRkU2hvcnRjdXRzSG9vayhjb25maWcubW9kUmVzdWx0cy5jb250ZW50cyk7XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgcmV0dXJuIHdpdGhYY29kZVByb2plY3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGFyZ2V0TmFtZShjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0TmFtZSk7XG4gICAgY29uc3QgZmlsZXBhdGggPSBgJHt0YXJnZXR9LyR7cGF0aC5iYXNlbmFtZShTT1VSQ0UpfWA7XG4gICAgZnMuY29weUZpbGVTeW5jKFNPVVJDRSwgcGF0aC5qb2luKGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsIGZpbGVwYXRoKSk7XG4gICAgaWYgKCFjb25maWcubW9kUmVzdWx0cy5oYXNGaWxlKGZpbGVwYXRoKSkge1xuICAgICAgSU9TQ29uZmlnLlhjb2RlVXRpbHMuYWRkQnVpbGRTb3VyY2VGaWxlVG9Hcm91cCh7XG4gICAgICAgIGZpbGVwYXRoLFxuICAgICAgICBncm91cE5hbWU6IHRhcmdldCxcbiAgICAgICAgcHJvamVjdDogY29uZmlnLm1vZFJlc3VsdHMsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG59O1xuIl19