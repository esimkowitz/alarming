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
exports.withAlarmIOS = void 0;
const config_plugins_1 = require("expo/config-plugins");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const sounds_1 = require("./sounds");
const withAlarmIOS = (config, props) => {
    // CocoaPods reads its own copy of the minimum version
    config = (0, config_plugins_1.withPodfileProperties)(config, (config) => {
        config.modResults['ios.deploymentTarget'] = '26.1';
        return config;
    });
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        config.modResults.NSAlarmKitUsageDescription =
            props.iosAlarmUsageDescription ??
                'This app uses alarms to wake you up at your scheduled times.';
        // Tells the native module where to save alarms
        if (props.iosAppGroupIdentifier) {
            config.modResults.ExpoAlarmAppGroup = props.iosAppGroupIdentifier;
        }
        return config;
    });
    if (props.iosAppGroupIdentifier) {
        config = (0, config_plugins_1.withEntitlementsPlist)(config, (config) => {
            const existingGroups = config.modResults['com.apple.security.application-groups'];
            const groups = Array.isArray(existingGroups) ? existingGroups : [];
            if (!groups.includes(props.iosAppGroupIdentifier)) {
                config.modResults['com.apple.security.application-groups'] = [
                    ...groups,
                    props.iosAppGroupIdentifier,
                ];
            }
            return config;
        });
    }
    config = (0, config_plugins_1.withXcodeProject)(config, (config) => {
        const xcodeProject = config.modResults;
        const projectRoot = config.modRequest.projectRoot;
        const buildConfigurations = xcodeProject.pbxXCBuildConfigurationSection?.();
        if (buildConfigurations) {
            Object.values(buildConfigurations).forEach((config) => {
                if (config.buildSettings) {
                    config.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '26.1';
                }
            });
        }
        const sounds = (0, sounds_1.bundledSounds)(props);
        if (sounds.length > 0) {
            const targetName = config.modRequest.projectName || 'Alarming';
            const platformProjectRoot = config.modRequest.platformProjectRoot;
            for (const { source, name } of sounds) {
                const absoluteSoundPath = path.resolve(projectRoot, source);
                if (fs.existsSync(absoluteSoundPath)) {
                    const destPath = path.join(platformProjectRoot, targetName, name);
                    fs.copyFileSync(absoluteSoundPath, destPath);
                    config_plugins_1.IOSConfig.XcodeUtils.addResourceFileToGroup({
                        filepath: destPath,
                        groupName: targetName,
                        isBuildFile: true,
                        project: xcodeProject,
                    });
                }
            }
        }
        return config;
    });
    return config;
};
exports.withAlarmIOS = withAlarmIOS;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFDN0IscUNBQXlDO0FBR2xDLE1BQU0sWUFBWSxHQUF1QyxDQUFDLE1BQU0sRUFBRSxLQUFLLEVBQUUsRUFBRTtJQUNoRixzREFBc0Q7SUFDdEQsTUFBTSxHQUFHLElBQUEsc0NBQXFCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDaEQsTUFBTSxDQUFDLFVBQVUsQ0FBQyxzQkFBc0IsQ0FBQyxHQUFHLE1BQU0sQ0FBQztRQUNuRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE1BQU0sR0FBRyxJQUFBLDhCQUFhLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDeEMsTUFBTSxDQUFDLFVBQVUsQ0FBQywwQkFBMEI7WUFDMUMsS0FBSyxDQUFDLHdCQUF3QjtnQkFDOUIsOERBQThELENBQUM7UUFFakUsK0NBQStDO1FBQy9DLElBQUksS0FBSyxDQUFDLHFCQUFxQixFQUFFLENBQUM7WUFDaEMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsR0FBRyxLQUFLLENBQUMscUJBQXFCLENBQUM7UUFDcEUsQ0FBQztRQUVELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsSUFBSSxLQUFLLENBQUMscUJBQXFCLEVBQUUsQ0FBQztRQUNoQyxNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUNoRCxNQUFNLGNBQWMsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLHVDQUF1QyxDQUFDLENBQUM7WUFFbEYsTUFBTSxNQUFNLEdBQWEsS0FBSyxDQUFDLE9BQU8sQ0FBQyxjQUFjLENBQUMsQ0FBQyxDQUFDLENBQUUsY0FBMkIsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDO1lBRTNGLElBQUksQ0FBQyxNQUFNLENBQUMsUUFBUSxDQUFDLEtBQUssQ0FBQyxxQkFBc0IsQ0FBQyxFQUFFLENBQUM7Z0JBQ25ELE1BQU0sQ0FBQyxVQUFVLENBQUMsdUNBQXVDLENBQUMsR0FBRztvQkFDM0QsR0FBRyxNQUFNO29CQUNULEtBQUssQ0FBQyxxQkFBc0I7aUJBQzdCLENBQUM7WUFDSixDQUFDO1lBRUQsT0FBTyxNQUFNLENBQUM7UUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFDTCxDQUFDO0lBRUQsTUFBTSxHQUFHLElBQUEsaUNBQWdCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDM0MsTUFBTSxZQUFZLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUN2QyxNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQztRQUVsRCxNQUFNLG1CQUFtQixHQUFHLFlBQVksQ0FBQyw4QkFBOEIsRUFBRSxFQUFFLENBQUM7UUFDNUUsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO1lBQ3hCLE1BQU0sQ0FBQyxNQUFNLENBQUMsbUJBQW1CLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFXLEVBQUUsRUFBRTtnQkFDekQsSUFBSSxNQUFNLENBQUMsYUFBYSxFQUFFLENBQUM7b0JBQ3pCLE1BQU0sQ0FBQyxhQUFhLENBQUMsMEJBQTBCLEdBQUcsTUFBTSxDQUFDO2dCQUMzRCxDQUFDO1lBQ0gsQ0FBQyxDQUFDLENBQUM7UUFDTCxDQUFDO1FBRUQsTUFBTSxNQUFNLEdBQUcsSUFBQSxzQkFBYSxFQUFDLEtBQUssQ0FBQyxDQUFDO1FBQ3BDLElBQUksTUFBTSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUN0QixNQUFNLFVBQVUsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsSUFBSSxVQUFVLENBQUM7WUFDL0QsTUFBTSxtQkFBbUIsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLG1CQUFtQixDQUFDO1lBRWxFLEtBQUssTUFBTSxFQUFFLE1BQU0sRUFBRSxJQUFJLEVBQUUsSUFBSSxNQUFNLEVBQUUsQ0FBQztnQkFDdEMsTUFBTSxpQkFBaUIsR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFdBQVcsRUFBRSxNQUFNLENBQUMsQ0FBQztnQkFFNUQsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsQ0FBQztvQkFDckMsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxtQkFBbUIsRUFBRSxVQUFVLEVBQUUsSUFBSSxDQUFDLENBQUM7b0JBRWxFLEVBQUUsQ0FBQyxZQUFZLENBQUMsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLENBQUM7b0JBQzdDLDBCQUFTLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDO3dCQUMxQyxRQUFRLEVBQUUsUUFBUTt3QkFDbEIsU0FBUyxFQUFFLFVBQVU7d0JBQ3JCLFdBQVcsRUFBRSxJQUFJO3dCQUNqQixPQUFPLEVBQUUsWUFBWTtxQkFDdEIsQ0FBQyxDQUFDO2dCQUNMLENBQUM7WUFDSCxDQUFDO1FBQ0gsQ0FBQztRQUVELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyxDQUFDO0FBNUVXLFFBQUEsWUFBWSxnQkE0RXZCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29uZmlnUGx1Z2luLFxuICB3aXRoSW5mb1BsaXN0LFxuICB3aXRoRW50aXRsZW1lbnRzUGxpc3QsXG4gIHdpdGhYY29kZVByb2plY3QsXG4gIHdpdGhQb2RmaWxlUHJvcGVydGllcyxcbiAgSU9TQ29uZmlnLFxufSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBidW5kbGVkU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5leHBvcnQgY29uc3Qgd2l0aEFsYXJtSU9TOiBDb25maWdQbHVnaW48RXhwb0FsYXJtUGx1Z2luUHJvcHM+ID0gKGNvbmZpZywgcHJvcHMpID0+IHtcbiAgLy8gQ29jb2FQb2RzIHJlYWRzIGl0cyBvd24gY29weSBvZiB0aGUgbWluaW11bSB2ZXJzaW9uXG4gIGNvbmZpZyA9IHdpdGhQb2RmaWxlUHJvcGVydGllcyhjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25maWcubW9kUmVzdWx0c1snaW9zLmRlcGxveW1lbnRUYXJnZXQnXSA9ICcyNi4xJztcbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICBjb25maWcgPSB3aXRoSW5mb1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLk5TQWxhcm1LaXRVc2FnZURlc2NyaXB0aW9uID1cbiAgICAgIHByb3BzLmlvc0FsYXJtVXNhZ2VEZXNjcmlwdGlvbiA/P1xuICAgICAgJ1RoaXMgYXBwIHVzZXMgYWxhcm1zIHRvIHdha2UgeW91IHVwIGF0IHlvdXIgc2NoZWR1bGVkIHRpbWVzLic7XG5cbiAgICAvLyBUZWxscyB0aGUgbmF0aXZlIG1vZHVsZSB3aGVyZSB0byBzYXZlIGFsYXJtc1xuICAgIGlmIChwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIpIHtcbiAgICAgIGNvbmZpZy5tb2RSZXN1bHRzLkV4cG9BbGFybUFwcEdyb3VwID0gcHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyO1xuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIGlmIChwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIpIHtcbiAgICBjb25maWcgPSB3aXRoRW50aXRsZW1lbnRzUGxpc3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgICBjb25zdCBleGlzdGluZ0dyb3VwcyA9IGNvbmZpZy5tb2RSZXN1bHRzWydjb20uYXBwbGUuc2VjdXJpdHkuYXBwbGljYXRpb24tZ3JvdXBzJ107XG5cbiAgICAgIGNvbnN0IGdyb3Vwczogc3RyaW5nW10gPSBBcnJheS5pc0FycmF5KGV4aXN0aW5nR3JvdXBzKSA/IChleGlzdGluZ0dyb3VwcyBhcyBzdHJpbmdbXSkgOiBbXTtcblxuICAgICAgaWYgKCFncm91cHMuaW5jbHVkZXMocHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyISkpIHtcbiAgICAgICAgY29uZmlnLm1vZFJlc3VsdHNbJ2NvbS5hcHBsZS5zZWN1cml0eS5hcHBsaWNhdGlvbi1ncm91cHMnXSA9IFtcbiAgICAgICAgICAuLi5ncm91cHMsXG4gICAgICAgICAgcHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyISxcbiAgICAgICAgXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGNvbmZpZztcbiAgICB9KTtcbiAgfVxuXG4gIGNvbmZpZyA9IHdpdGhYY29kZVByb2plY3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgeGNvZGVQcm9qZWN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgcHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0Um9vdDtcblxuICAgIGNvbnN0IGJ1aWxkQ29uZmlndXJhdGlvbnMgPSB4Y29kZVByb2plY3QucGJ4WENCdWlsZENvbmZpZ3VyYXRpb25TZWN0aW9uPy4oKTtcbiAgICBpZiAoYnVpbGRDb25maWd1cmF0aW9ucykge1xuICAgICAgT2JqZWN0LnZhbHVlcyhidWlsZENvbmZpZ3VyYXRpb25zKS5mb3JFYWNoKChjb25maWc6IGFueSkgPT4ge1xuICAgICAgICBpZiAoY29uZmlnLmJ1aWxkU2V0dGluZ3MpIHtcbiAgICAgICAgICBjb25maWcuYnVpbGRTZXR0aW5ncy5JUEhPTkVPU19ERVBMT1lNRU5UX1RBUkdFVCA9ICcyNi4xJztcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc291bmRzID0gYnVuZGxlZFNvdW5kcyhwcm9wcyk7XG4gICAgaWYgKHNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXROYW1lID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICAgIGNvbnN0IHBsYXRmb3JtUHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290O1xuXG4gICAgICBmb3IgKGNvbnN0IHsgc291cmNlLCBuYW1lIH0gb2Ygc291bmRzKSB7XG4gICAgICAgIGNvbnN0IGFic29sdXRlU291bmRQYXRoID0gcGF0aC5yZXNvbHZlKHByb2plY3RSb290LCBzb3VyY2UpO1xuXG4gICAgICAgIGlmIChmcy5leGlzdHNTeW5jKGFic29sdXRlU291bmRQYXRoKSkge1xuICAgICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKHBsYXRmb3JtUHJvamVjdFJvb3QsIHRhcmdldE5hbWUsIG5hbWUpO1xuXG4gICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG4gICAgICAgICAgSU9TQ29uZmlnLlhjb2RlVXRpbHMuYWRkUmVzb3VyY2VGaWxlVG9Hcm91cCh7XG4gICAgICAgICAgICBmaWxlcGF0aDogZGVzdFBhdGgsXG4gICAgICAgICAgICBncm91cE5hbWU6IHRhcmdldE5hbWUsXG4gICAgICAgICAgICBpc0J1aWxkRmlsZTogdHJ1ZSxcbiAgICAgICAgICAgIHByb2plY3Q6IHhjb2RlUHJvamVjdCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIHJldHVybiBjb25maWc7XG59O1xuIl19