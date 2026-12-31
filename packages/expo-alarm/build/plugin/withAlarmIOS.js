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
const withAlarmShortcuts_1 = require("./withAlarmShortcuts");
const DEPLOYMENT_TARGET = '26.1';
const withAlarmIOS = (config, props) => {
    // CocoaPods reads its own copy of the minimum version
    config = (0, config_plugins_1.withPodfileProperties)(config, (config) => {
        config.modResults['ios.deploymentTarget'] = DEPLOYMENT_TARGET;
        return config;
    });
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        config.modResults.NSAlarmKitUsageDescription =
            props.iosAlarmUsageDescription ??
                'This app uses alarms to wake you up at your scheduled times.';
        // AlarmKit's countdowns do without, but StuckActivity.swift starts one of its own
        config.modResults.NSSupportsLiveActivities = true;
        // Tells the native module where to save alarms
        if (props.iosAppGroupIdentifier) {
            config.modResults.ExpoAlarmAppGroup = props.iosAppGroupIdentifier;
        }
        return config;
    });
    config = (0, config_plugins_1.withEntitlementsPlist)(config, (config) => {
        const group = props.iosAppGroupIdentifier;
        if (group) {
            const existingGroups = config.modResults['com.apple.security.application-groups'];
            const groups = Array.isArray(existingGroups) ? existingGroups : [];
            if (!groups.includes(group)) {
                config.modResults['com.apple.security.application-groups'] = [...groups, group];
            }
        }
        // Lets the notification beside a ring through a Focus
        config.modResults['com.apple.developer.usernotifications.time-sensitive'] = true;
        return config;
    });
    config = (0, config_plugins_1.withXcodeProject)(config, (config) => {
        const xcodeProject = config.modResults;
        const projectRoot = config.modRequest.projectRoot;
        const buildConfigurations = xcodeProject.pbxXCBuildConfigurationSection?.();
        if (buildConfigurations) {
            Object.values(buildConfigurations).forEach((config) => {
                if (config.buildSettings) {
                    config.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = DEPLOYMENT_TARGET;
                }
            });
        }
        const sounds = (0, sounds_1.existingSounds)(props, projectRoot);
        if (sounds.length > 0) {
            const target = (0, withAlarmShortcuts_1.targetName)(config.modRequest.projectName);
            const platformProjectRoot = config.modRequest.platformProjectRoot;
            for (const { source, name } of sounds) {
                const destPath = path.join(platformProjectRoot, target, name);
                fs.copyFileSync(source, destPath);
                config_plugins_1.IOSConfig.XcodeUtils.addResourceFileToGroup({
                    filepath: destPath,
                    groupName: target,
                    isBuildFile: true,
                    project: xcodeProject,
                });
            }
        }
        return config;
    });
    return (0, withAlarmShortcuts_1.withAlarmShortcuts)(config);
};
exports.withAlarmIOS = withAlarmIOS;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFDN0IscUNBQTBDO0FBQzFDLDZEQUFzRTtBQUd0RSxNQUFNLGlCQUFpQixHQUFHLE1BQU0sQ0FBQztBQUUxQixNQUFNLFlBQVksR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDaEYsc0RBQXNEO0lBQ3RELE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ2hELE1BQU0sQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUMsR0FBRyxpQkFBaUIsQ0FBQztRQUM5RCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE1BQU0sR0FBRyxJQUFBLDhCQUFhLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDeEMsTUFBTSxDQUFDLFVBQVUsQ0FBQywwQkFBMEI7WUFDMUMsS0FBSyxDQUFDLHdCQUF3QjtnQkFDOUIsOERBQThELENBQUM7UUFFakUsa0ZBQWtGO1FBQ2xGLE1BQU0sQ0FBQyxVQUFVLENBQUMsd0JBQXdCLEdBQUcsSUFBSSxDQUFDO1FBRWxELCtDQUErQztRQUMvQyxJQUFJLEtBQUssQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1lBQ2hDLE1BQU0sQ0FBQyxVQUFVLENBQUMsaUJBQWlCLEdBQUcsS0FBSyxDQUFDLHFCQUFxQixDQUFDO1FBQ3BFLENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ2hELE1BQU0sS0FBSyxHQUFHLEtBQUssQ0FBQyxxQkFBcUIsQ0FBQztRQUMxQyxJQUFJLEtBQUssRUFBRSxDQUFDO1lBQ1YsTUFBTSxjQUFjLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxDQUFDO1lBRWxGLE1BQU0sTUFBTSxHQUFhLEtBQUssQ0FBQyxPQUFPLENBQUMsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFFLGNBQTJCLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztZQUUzRixJQUFJLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxLQUFLLENBQUMsRUFBRSxDQUFDO2dCQUM1QixNQUFNLENBQUMsVUFBVSxDQUFDLHVDQUF1QyxDQUFDLEdBQUcsQ0FBQyxHQUFHLE1BQU0sRUFBRSxLQUFLLENBQUMsQ0FBQztZQUNsRixDQUFDO1FBQ0gsQ0FBQztRQUVELHNEQUFzRDtRQUN0RCxNQUFNLENBQUMsVUFBVSxDQUFDLHNEQUFzRCxDQUFDLEdBQUcsSUFBSSxDQUFDO1FBRWpGLE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsTUFBTSxHQUFHLElBQUEsaUNBQWdCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDM0MsTUFBTSxZQUFZLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUN2QyxNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQztRQUVsRCxNQUFNLG1CQUFtQixHQUFHLFlBQVksQ0FBQyw4QkFBOEIsRUFBRSxFQUFFLENBQUM7UUFDNUUsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO1lBQ3hCLE1BQU0sQ0FBQyxNQUFNLENBQUMsbUJBQW1CLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFXLEVBQUUsRUFBRTtnQkFDekQsSUFBSSxNQUFNLENBQUMsYUFBYSxFQUFFLENBQUM7b0JBQ3pCLE1BQU0sQ0FBQyxhQUFhLENBQUMsMEJBQTBCLEdBQUcsaUJBQWlCLENBQUM7Z0JBQ3RFLENBQUM7WUFDSCxDQUFDLENBQUMsQ0FBQztRQUNMLENBQUM7UUFFRCxNQUFNLE1BQU0sR0FBRyxJQUFBLHVCQUFjLEVBQUMsS0FBSyxFQUFFLFdBQVcsQ0FBQyxDQUFDO1FBQ2xELElBQUksTUFBTSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUN0QixNQUFNLE1BQU0sR0FBRyxJQUFBLCtCQUFVLEVBQUMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLENBQUMsQ0FBQztZQUN6RCxNQUFNLG1CQUFtQixHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLENBQUM7WUFFbEUsS0FBSyxNQUFNLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxJQUFJLE1BQU0sRUFBRSxDQUFDO2dCQUN0QyxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG1CQUFtQixFQUFFLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQztnQkFFOUQsRUFBRSxDQUFDLFlBQVksQ0FBQyxNQUFNLEVBQUUsUUFBUSxDQUFDLENBQUM7Z0JBQ2xDLDBCQUFTLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDO29CQUMxQyxRQUFRLEVBQUUsUUFBUTtvQkFDbEIsU0FBUyxFQUFFLE1BQU07b0JBQ2pCLFdBQVcsRUFBRSxJQUFJO29CQUNqQixPQUFPLEVBQUUsWUFBWTtpQkFDdEIsQ0FBQyxDQUFDO1lBQ0wsQ0FBQztRQUNILENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE9BQU8sSUFBQSx1Q0FBa0IsRUFBQyxNQUFNLENBQUMsQ0FBQztBQUNwQyxDQUFDLENBQUM7QUE1RVcsUUFBQSxZQUFZLGdCQTRFdkIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhJbmZvUGxpc3QsXG4gIHdpdGhFbnRpdGxlbWVudHNQbGlzdCxcbiAgd2l0aFhjb2RlUHJvamVjdCxcbiAgd2l0aFBvZGZpbGVQcm9wZXJ0aWVzLFxuICBJT1NDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IGV4aXN0aW5nU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgdGFyZ2V0TmFtZSwgd2l0aEFsYXJtU2hvcnRjdXRzIH0gZnJvbSAnLi93aXRoQWxhcm1TaG9ydGN1dHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5jb25zdCBERVBMT1lNRU5UX1RBUkdFVCA9ICcyNi4xJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUlPUzogQ29uZmlnUGx1Z2luPEV4cG9BbGFybVBsdWdpblByb3BzPiA9IChjb25maWcsIHByb3BzKSA9PiB7XG4gIC8vIENvY29hUG9kcyByZWFkcyBpdHMgb3duIGNvcHkgb2YgdGhlIG1pbmltdW0gdmVyc2lvblxuICBjb25maWcgPSB3aXRoUG9kZmlsZVByb3BlcnRpZXMoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uZmlnLm1vZFJlc3VsdHNbJ2lvcy5kZXBsb3ltZW50VGFyZ2V0J10gPSBERVBMT1lNRU5UX1RBUkdFVDtcbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICBjb25maWcgPSB3aXRoSW5mb1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLk5TQWxhcm1LaXRVc2FnZURlc2NyaXB0aW9uID1cbiAgICAgIHByb3BzLmlvc0FsYXJtVXNhZ2VEZXNjcmlwdGlvbiA/P1xuICAgICAgJ1RoaXMgYXBwIHVzZXMgYWxhcm1zIHRvIHdha2UgeW91IHVwIGF0IHlvdXIgc2NoZWR1bGVkIHRpbWVzLic7XG5cbiAgICAvLyBBbGFybUtpdCdzIGNvdW50ZG93bnMgZG8gd2l0aG91dCwgYnV0IFN0dWNrQWN0aXZpdHkuc3dpZnQgc3RhcnRzIG9uZSBvZiBpdHMgb3duXG4gICAgY29uZmlnLm1vZFJlc3VsdHMuTlNTdXBwb3J0c0xpdmVBY3Rpdml0aWVzID0gdHJ1ZTtcblxuICAgIC8vIFRlbGxzIHRoZSBuYXRpdmUgbW9kdWxlIHdoZXJlIHRvIHNhdmUgYWxhcm1zXG4gICAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgICAgY29uZmlnLm1vZFJlc3VsdHMuRXhwb0FsYXJtQXBwR3JvdXAgPSBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXI7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgY29uZmlnID0gd2l0aEVudGl0bGVtZW50c1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IGdyb3VwID0gcHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyO1xuICAgIGlmIChncm91cCkge1xuICAgICAgY29uc3QgZXhpc3RpbmdHcm91cHMgPSBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddO1xuXG4gICAgICBjb25zdCBncm91cHM6IHN0cmluZ1tdID0gQXJyYXkuaXNBcnJheShleGlzdGluZ0dyb3VwcykgPyAoZXhpc3RpbmdHcm91cHMgYXMgc3RyaW5nW10pIDogW107XG5cbiAgICAgIGlmICghZ3JvdXBzLmluY2x1ZGVzKGdyb3VwKSkge1xuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddID0gWy4uLmdyb3VwcywgZ3JvdXBdO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExldHMgdGhlIG5vdGlmaWNhdGlvbiBiZXNpZGUgYSByaW5nIHRocm91Z2ggYSBGb2N1c1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzWydjb20uYXBwbGUuZGV2ZWxvcGVyLnVzZXJub3RpZmljYXRpb25zLnRpbWUtc2Vuc2l0aXZlJ10gPSB0cnVlO1xuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgY29uZmlnID0gd2l0aFhjb2RlUHJvamVjdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25zdCB4Y29kZVByb2plY3QgPSBjb25maWcubW9kUmVzdWx0cztcbiAgICBjb25zdCBwcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290O1xuXG4gICAgY29uc3QgYnVpbGRDb25maWd1cmF0aW9ucyA9IHhjb2RlUHJvamVjdC5wYnhYQ0J1aWxkQ29uZmlndXJhdGlvblNlY3Rpb24/LigpO1xuICAgIGlmIChidWlsZENvbmZpZ3VyYXRpb25zKSB7XG4gICAgICBPYmplY3QudmFsdWVzKGJ1aWxkQ29uZmlndXJhdGlvbnMpLmZvckVhY2goKGNvbmZpZzogYW55KSA9PiB7XG4gICAgICAgIGlmIChjb25maWcuYnVpbGRTZXR0aW5ncykge1xuICAgICAgICAgIGNvbmZpZy5idWlsZFNldHRpbmdzLklQSE9ORU9TX0RFUExPWU1FTlRfVEFSR0VUID0gREVQTE9ZTUVOVF9UQVJHRVQ7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IHNvdW5kcyA9IGV4aXN0aW5nU291bmRzKHByb3BzLCBwcm9qZWN0Um9vdCk7XG4gICAgaWYgKHNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0YXJnZXROYW1lKGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3ROYW1lKTtcbiAgICAgIGNvbnN0IHBsYXRmb3JtUHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290O1xuXG4gICAgICBmb3IgKGNvbnN0IHsgc291cmNlLCBuYW1lIH0gb2Ygc291bmRzKSB7XG4gICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKHBsYXRmb3JtUHJvamVjdFJvb3QsIHRhcmdldCwgbmFtZSk7XG5cbiAgICAgICAgZnMuY29weUZpbGVTeW5jKHNvdXJjZSwgZGVzdFBhdGgpO1xuICAgICAgICBJT1NDb25maWcuWGNvZGVVdGlscy5hZGRSZXNvdXJjZUZpbGVUb0dyb3VwKHtcbiAgICAgICAgICBmaWxlcGF0aDogZGVzdFBhdGgsXG4gICAgICAgICAgZ3JvdXBOYW1lOiB0YXJnZXQsXG4gICAgICAgICAgaXNCdWlsZEZpbGU6IHRydWUsXG4gICAgICAgICAgcHJvamVjdDogeGNvZGVQcm9qZWN0LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICByZXR1cm4gd2l0aEFsYXJtU2hvcnRjdXRzKGNvbmZpZyk7XG59O1xuIl19