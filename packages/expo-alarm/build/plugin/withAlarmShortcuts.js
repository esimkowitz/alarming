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
exports.withAlarmShortcuts = void 0;
exports.addShortcutsHook = addShortcutsHook;
const config_plugins_1 = require("expo/config-plugins");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const SOURCE = path.resolve(__dirname, '../../ios/AppTarget/AlarmShortcuts.swift');
const HOOK = 'AlarmShortcutsHook.register { AlarmShortcuts.updateAppShortcutParameters() }';
/** The line that ends the app's start, with its indentation */
const START = /^([ \t]*)return super\.application\(application, didFinishLaunchingWithOptions: launchOptions\)/m;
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
        const target = config.modRequest.projectName || 'Alarming';
        const file = path.join(config.modRequest.platformProjectRoot, target, path.basename(SOURCE));
        fs.copyFileSync(SOURCE, file);
        if (!config.modResults.hasFile(`${target}/${path.basename(SOURCE)}`)) {
            config_plugins_1.IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
                filepath: `${target}/${path.basename(SOURCE)}`,
                groupName: target,
                project: config.modResults,
            });
        }
        return config;
    });
};
exports.withAlarmShortcuts = withAlarmShortcuts;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtU2hvcnRjdXRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1TaG9ydGN1dHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBVUEsNENBTUM7QUFoQkQsd0RBQWlHO0FBQ2pHLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFFN0IsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxTQUFTLEVBQUUsMENBQTBDLENBQUMsQ0FBQztBQUNuRixNQUFNLElBQUksR0FBRyw4RUFBOEUsQ0FBQztBQUM1RiwrREFBK0Q7QUFDL0QsTUFBTSxLQUFLLEdBQ1Qsa0dBQWtHLENBQUM7QUFFckcsU0FBZ0IsZ0JBQWdCLENBQUMsUUFBZ0I7SUFDL0MsSUFBSSxRQUFRLENBQUMsUUFBUSxDQUFDLElBQUksQ0FBQztRQUFFLE9BQU8sUUFBUSxDQUFDO0lBQzdDLElBQUksQ0FBQyxLQUFLLENBQUMsSUFBSSxDQUFDLFFBQVEsQ0FBQyxFQUFFLENBQUM7UUFDMUIsTUFBTSxJQUFJLEtBQUssQ0FBQyw0RUFBNEUsQ0FBQyxDQUFDO0lBQ2hHLENBQUM7SUFDRCxPQUFPLDhCQUE4QixRQUFRLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxFQUFFLEtBQUssSUFBSSxNQUFNLENBQUMsQ0FBQztBQUNsRixDQUFDO0FBRUQsb0dBQW9HO0FBQzdGLE1BQU0sa0JBQWtCLEdBQWlCLENBQUMsTUFBTSxFQUFFLEVBQUU7SUFDekQsTUFBTSxHQUFHLElBQUEsZ0NBQWUsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUMxQyxNQUFNLENBQUMsVUFBVSxDQUFDLFFBQVEsR0FBRyxnQkFBZ0IsQ0FBQyxNQUFNLENBQUMsVUFBVSxDQUFDLFFBQVEsQ0FBQyxDQUFDO1FBQzFFLE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsT0FBTyxJQUFBLGlDQUFnQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ3pDLE1BQU0sTUFBTSxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxJQUFJLFVBQVUsQ0FBQztRQUMzRCxNQUFNLElBQUksR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLEVBQUUsTUFBTSxFQUFFLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLENBQUMsQ0FBQztRQUM3RixFQUFFLENBQUMsWUFBWSxDQUFDLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQztRQUM5QixJQUFJLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsR0FBRyxNQUFNLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsRUFBRSxDQUFDLEVBQUUsQ0FBQztZQUNyRSwwQkFBUyxDQUFDLFVBQVUsQ0FBQyx5QkFBeUIsQ0FBQztnQkFDN0MsUUFBUSxFQUFFLEdBQUcsTUFBTSxJQUFJLElBQUksQ0FBQyxRQUFRLENBQUMsTUFBTSxDQUFDLEVBQUU7Z0JBQzlDLFNBQVMsRUFBRSxNQUFNO2dCQUNqQixPQUFPLEVBQUUsTUFBTSxDQUFDLFVBQVU7YUFDM0IsQ0FBQyxDQUFDO1FBQ0wsQ0FBQztRQUNELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0FBQ0wsQ0FBQyxDQUFDO0FBbkJXLFFBQUEsa0JBQWtCLHNCQW1CN0IiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBDb25maWdQbHVnaW4sIElPU0NvbmZpZywgd2l0aEFwcERlbGVnYXRlLCB3aXRoWGNvZGVQcm9qZWN0IH0gZnJvbSAnZXhwby9jb25maWctcGx1Z2lucyc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuXG5jb25zdCBTT1VSQ0UgPSBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi4vLi4vaW9zL0FwcFRhcmdldC9BbGFybVNob3J0Y3V0cy5zd2lmdCcpO1xuY29uc3QgSE9PSyA9ICdBbGFybVNob3J0Y3V0c0hvb2sucmVnaXN0ZXIgeyBBbGFybVNob3J0Y3V0cy51cGRhdGVBcHBTaG9ydGN1dFBhcmFtZXRlcnMoKSB9Jztcbi8qKiBUaGUgbGluZSB0aGF0IGVuZHMgdGhlIGFwcCdzIHN0YXJ0LCB3aXRoIGl0cyBpbmRlbnRhdGlvbiAqL1xuY29uc3QgU1RBUlQgPVxuICAvXihbIFxcdF0qKXJldHVybiBzdXBlclxcLmFwcGxpY2F0aW9uXFwoYXBwbGljYXRpb24sIGRpZEZpbmlzaExhdW5jaGluZ1dpdGhPcHRpb25zOiBsYXVuY2hPcHRpb25zXFwpL207XG5cbmV4cG9ydCBmdW5jdGlvbiBhZGRTaG9ydGN1dHNIb29rKGRlbGVnYXRlOiBzdHJpbmcpOiBzdHJpbmcge1xuICBpZiAoZGVsZWdhdGUuaW5jbHVkZXMoSE9PSykpIHJldHVybiBkZWxlZ2F0ZTtcbiAgaWYgKCFTVEFSVC50ZXN0KGRlbGVnYXRlKSkge1xuICAgIHRocm93IG5ldyBFcnJvcignZXhwby1hbGFybTogQXBwRGVsZWdhdGUgaGFzIGNoYW5nZWQsIHNvIHRoZSBTaXJpIHNob3J0Y3V0cyBjYW5ub3QgYmUgYWRkZWQnKTtcbiAgfVxuICByZXR1cm4gYGludGVybmFsIGltcG9ydCBFeHBvQWxhcm1cXG4ke2RlbGVnYXRlfWAucmVwbGFjZShTVEFSVCwgYCQxJHtIT09LfVxcbiQmYCk7XG59XG5cbi8qKiBQdXRzIHRoZSBsaXN0IG9mIFNpcmkgcGhyYXNlcyBpbnRvIHRoZSBhcHAgaXRzZWxmLCB3aGljaCBpcyB0aGUgb25seSBwbGFjZSBpT1MgcmVhZHMgaXQgZnJvbS4gKi9cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1TaG9ydGN1dHM6IENvbmZpZ1BsdWdpbiA9IChjb25maWcpID0+IHtcbiAgY29uZmlnID0gd2l0aEFwcERlbGVnYXRlKGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLmNvbnRlbnRzID0gYWRkU2hvcnRjdXRzSG9vayhjb25maWcubW9kUmVzdWx0cy5jb250ZW50cyk7XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgcmV0dXJuIHdpdGhYY29kZVByb2plY3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICBjb25zdCBmaWxlID0gcGF0aC5qb2luKGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsIHRhcmdldCwgcGF0aC5iYXNlbmFtZShTT1VSQ0UpKTtcbiAgICBmcy5jb3B5RmlsZVN5bmMoU09VUkNFLCBmaWxlKTtcbiAgICBpZiAoIWNvbmZpZy5tb2RSZXN1bHRzLmhhc0ZpbGUoYCR7dGFyZ2V0fS8ke3BhdGguYmFzZW5hbWUoU09VUkNFKX1gKSkge1xuICAgICAgSU9TQ29uZmlnLlhjb2RlVXRpbHMuYWRkQnVpbGRTb3VyY2VGaWxlVG9Hcm91cCh7XG4gICAgICAgIGZpbGVwYXRoOiBgJHt0YXJnZXR9LyR7cGF0aC5iYXNlbmFtZShTT1VSQ0UpfWAsXG4gICAgICAgIGdyb3VwTmFtZTogdGFyZ2V0LFxuICAgICAgICBwcm9qZWN0OiBjb25maWcubW9kUmVzdWx0cyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcbn07XG4iXX0=