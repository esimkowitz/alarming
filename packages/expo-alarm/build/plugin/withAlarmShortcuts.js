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
const START = 'return super.application(application, didFinishLaunchingWithOptions: launchOptions)';
function addShortcutsHook(delegate) {
    if (delegate.includes(HOOK))
        return delegate;
    if (!delegate.includes(START)) {
        throw new Error('expo-alarm: AppDelegate has changed, so the Siri shortcuts cannot be added');
    }
    return `internal import ExpoAlarm\n${delegate}`.replace(new RegExp(`^([ \\t]*)${START.replace(/[().]/g, '\\$&')}`, 'm'), `$1${HOOK}\n$1${START}`);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtU2hvcnRjdXRzLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1TaG9ydGN1dHMudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBUUEsNENBU0M7QUFqQkQsd0RBQWlHO0FBQ2pHLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFFN0IsTUFBTSxNQUFNLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxTQUFTLEVBQUUsMENBQTBDLENBQUMsQ0FBQztBQUNuRixNQUFNLElBQUksR0FBRyw4RUFBOEUsQ0FBQztBQUM1RixNQUFNLEtBQUssR0FBRyxxRkFBcUYsQ0FBQztBQUVwRyxTQUFnQixnQkFBZ0IsQ0FBQyxRQUFnQjtJQUMvQyxJQUFJLFFBQVEsQ0FBQyxRQUFRLENBQUMsSUFBSSxDQUFDO1FBQUUsT0FBTyxRQUFRLENBQUM7SUFDN0MsSUFBSSxDQUFDLFFBQVEsQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQztRQUM5QixNQUFNLElBQUksS0FBSyxDQUFDLDRFQUE0RSxDQUFDLENBQUM7SUFDaEcsQ0FBQztJQUNELE9BQU8sOEJBQThCLFFBQVEsRUFBRSxDQUFDLE9BQU8sQ0FDckQsSUFBSSxNQUFNLENBQUMsYUFBYSxLQUFLLENBQUMsT0FBTyxDQUFDLFFBQVEsRUFBRSxNQUFNLENBQUMsRUFBRSxFQUFFLEdBQUcsQ0FBQyxFQUMvRCxLQUFLLElBQUksT0FBTyxLQUFLLEVBQUUsQ0FDeEIsQ0FBQztBQUNKLENBQUM7QUFFRCxvR0FBb0c7QUFDN0YsTUFBTSxrQkFBa0IsR0FBaUIsQ0FBQyxNQUFNLEVBQUUsRUFBRTtJQUN6RCxNQUFNLEdBQUcsSUFBQSxnQ0FBZSxFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQzFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsUUFBUSxHQUFHLGdCQUFnQixDQUFDLE1BQU0sQ0FBQyxVQUFVLENBQUMsUUFBUSxDQUFDLENBQUM7UUFDMUUsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxPQUFPLElBQUEsaUNBQWdCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDekMsTUFBTSxNQUFNLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLElBQUksVUFBVSxDQUFDO1FBQzNELE1BQU0sSUFBSSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxtQkFBbUIsRUFBRSxNQUFNLEVBQUUsSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsQ0FBQyxDQUFDO1FBQzdGLEVBQUUsQ0FBQyxZQUFZLENBQUMsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDO1FBQzlCLElBQUksQ0FBQyxNQUFNLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxHQUFHLE1BQU0sSUFBSSxJQUFJLENBQUMsUUFBUSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUMsRUFBRSxDQUFDO1lBQ3JFLDBCQUFTLENBQUMsVUFBVSxDQUFDLHlCQUF5QixDQUFDO2dCQUM3QyxRQUFRLEVBQUUsR0FBRyxNQUFNLElBQUksSUFBSSxDQUFDLFFBQVEsQ0FBQyxNQUFNLENBQUMsRUFBRTtnQkFDOUMsU0FBUyxFQUFFLE1BQU07Z0JBQ2pCLE9BQU8sRUFBRSxNQUFNLENBQUMsVUFBVTthQUMzQixDQUFDLENBQUM7UUFDTCxDQUFDO1FBQ0QsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7QUFDTCxDQUFDLENBQUM7QUFuQlcsUUFBQSxrQkFBa0Isc0JBbUI3QiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IENvbmZpZ1BsdWdpbiwgSU9TQ29uZmlnLCB3aXRoQXBwRGVsZWdhdGUsIHdpdGhYY29kZVByb2plY3QgfSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5cbmNvbnN0IFNPVVJDRSA9IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICcuLi8uLi9pb3MvQXBwVGFyZ2V0L0FsYXJtU2hvcnRjdXRzLnN3aWZ0Jyk7XG5jb25zdCBIT09LID0gJ0FsYXJtU2hvcnRjdXRzSG9vay5yZWdpc3RlciB7IEFsYXJtU2hvcnRjdXRzLnVwZGF0ZUFwcFNob3J0Y3V0UGFyYW1ldGVycygpIH0nO1xuY29uc3QgU1RBUlQgPSAncmV0dXJuIHN1cGVyLmFwcGxpY2F0aW9uKGFwcGxpY2F0aW9uLCBkaWRGaW5pc2hMYXVuY2hpbmdXaXRoT3B0aW9uczogbGF1bmNoT3B0aW9ucyknO1xuXG5leHBvcnQgZnVuY3Rpb24gYWRkU2hvcnRjdXRzSG9vayhkZWxlZ2F0ZTogc3RyaW5nKTogc3RyaW5nIHtcbiAgaWYgKGRlbGVnYXRlLmluY2x1ZGVzKEhPT0spKSByZXR1cm4gZGVsZWdhdGU7XG4gIGlmICghZGVsZWdhdGUuaW5jbHVkZXMoU1RBUlQpKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdleHBvLWFsYXJtOiBBcHBEZWxlZ2F0ZSBoYXMgY2hhbmdlZCwgc28gdGhlIFNpcmkgc2hvcnRjdXRzIGNhbm5vdCBiZSBhZGRlZCcpO1xuICB9XG4gIHJldHVybiBgaW50ZXJuYWwgaW1wb3J0IEV4cG9BbGFybVxcbiR7ZGVsZWdhdGV9YC5yZXBsYWNlKFxuICAgIG5ldyBSZWdFeHAoYF4oWyBcXFxcdF0qKSR7U1RBUlQucmVwbGFjZSgvWygpLl0vZywgJ1xcXFwkJicpfWAsICdtJyksXG4gICAgYCQxJHtIT09LfVxcbiQxJHtTVEFSVH1gXG4gICk7XG59XG5cbi8qKiBQdXRzIHRoZSBsaXN0IG9mIFNpcmkgcGhyYXNlcyBpbnRvIHRoZSBhcHAgaXRzZWxmLCB3aGljaCBpcyB0aGUgb25seSBwbGFjZSBpT1MgcmVhZHMgaXQgZnJvbS4gKi9cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1TaG9ydGN1dHM6IENvbmZpZ1BsdWdpbiA9IChjb25maWcpID0+IHtcbiAgY29uZmlnID0gd2l0aEFwcERlbGVnYXRlKGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLmNvbnRlbnRzID0gYWRkU2hvcnRjdXRzSG9vayhjb25maWcubW9kUmVzdWx0cy5jb250ZW50cyk7XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgcmV0dXJuIHdpdGhYY29kZVByb2plY3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICBjb25zdCBmaWxlID0gcGF0aC5qb2luKGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3QsIHRhcmdldCwgcGF0aC5iYXNlbmFtZShTT1VSQ0UpKTtcbiAgICBmcy5jb3B5RmlsZVN5bmMoU09VUkNFLCBmaWxlKTtcbiAgICBpZiAoIWNvbmZpZy5tb2RSZXN1bHRzLmhhc0ZpbGUoYCR7dGFyZ2V0fS8ke3BhdGguYmFzZW5hbWUoU09VUkNFKX1gKSkge1xuICAgICAgSU9TQ29uZmlnLlhjb2RlVXRpbHMuYWRkQnVpbGRTb3VyY2VGaWxlVG9Hcm91cCh7XG4gICAgICAgIGZpbGVwYXRoOiBgJHt0YXJnZXR9LyR7cGF0aC5iYXNlbmFtZShTT1VSQ0UpfWAsXG4gICAgICAgIGdyb3VwTmFtZTogdGFyZ2V0LFxuICAgICAgICBwcm9qZWN0OiBjb25maWcubW9kUmVzdWx0cyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcbn07XG4iXX0=