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
    return (0, withAlarmShortcuts_1.withAlarmShortcuts)(config);
};
exports.withAlarmIOS = withAlarmIOS;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFDN0IscUNBQXlDO0FBQ3pDLDZEQUEwRDtBQUduRCxNQUFNLFlBQVksR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDaEYsc0RBQXNEO0lBQ3RELE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ2hELE1BQU0sQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUMsR0FBRyxNQUFNLENBQUM7UUFDbkQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxNQUFNLEdBQUcsSUFBQSw4QkFBYSxFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ3hDLE1BQU0sQ0FBQyxVQUFVLENBQUMsMEJBQTBCO1lBQzFDLEtBQUssQ0FBQyx3QkFBd0I7Z0JBQzlCLDhEQUE4RCxDQUFDO1FBRWpFLCtDQUErQztRQUMvQyxJQUFJLEtBQUssQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1lBQ2hDLE1BQU0sQ0FBQyxVQUFVLENBQUMsaUJBQWlCLEdBQUcsS0FBSyxDQUFDLHFCQUFxQixDQUFDO1FBQ3BFLENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILElBQUksS0FBSyxDQUFDLHFCQUFxQixFQUFFLENBQUM7UUFDaEMsTUFBTSxHQUFHLElBQUEsc0NBQXFCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7WUFDaEQsTUFBTSxjQUFjLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxDQUFDO1lBRWxGLE1BQU0sTUFBTSxHQUFhLEtBQUssQ0FBQyxPQUFPLENBQUMsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFFLGNBQTJCLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztZQUUzRixJQUFJLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxLQUFLLENBQUMscUJBQXNCLENBQUMsRUFBRSxDQUFDO2dCQUNuRCxNQUFNLENBQUMsVUFBVSxDQUFDLHVDQUF1QyxDQUFDLEdBQUc7b0JBQzNELEdBQUcsTUFBTTtvQkFDVCxLQUFLLENBQUMscUJBQXNCO2lCQUM3QixDQUFDO1lBQ0osQ0FBQztZQUVELE9BQU8sTUFBTSxDQUFDO1FBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBQ0wsQ0FBQztJQUVELE1BQU0sR0FBRyxJQUFBLGlDQUFnQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQzNDLE1BQU0sWUFBWSxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUM7UUFDdkMsTUFBTSxXQUFXLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLENBQUM7UUFFbEQsTUFBTSxtQkFBbUIsR0FBRyxZQUFZLENBQUMsOEJBQThCLEVBQUUsRUFBRSxDQUFDO1FBQzVFLElBQUksbUJBQW1CLEVBQUUsQ0FBQztZQUN4QixNQUFNLENBQUMsTUFBTSxDQUFDLG1CQUFtQixDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsTUFBVyxFQUFFLEVBQUU7Z0JBQ3pELElBQUksTUFBTSxDQUFDLGFBQWEsRUFBRSxDQUFDO29CQUN6QixNQUFNLENBQUMsYUFBYSxDQUFDLDBCQUEwQixHQUFHLE1BQU0sQ0FBQztnQkFDM0QsQ0FBQztZQUNILENBQUMsQ0FBQyxDQUFDO1FBQ0wsQ0FBQztRQUVELE1BQU0sTUFBTSxHQUFHLElBQUEsc0JBQWEsRUFBQyxLQUFLLENBQUMsQ0FBQztRQUNwQyxJQUFJLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7WUFDdEIsTUFBTSxVQUFVLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLElBQUksVUFBVSxDQUFDO1lBQy9ELE1BQU0sbUJBQW1CLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxtQkFBbUIsQ0FBQztZQUVsRSxLQUFLLE1BQU0sRUFBRSxNQUFNLEVBQUUsSUFBSSxFQUFFLElBQUksTUFBTSxFQUFFLENBQUM7Z0JBQ3RDLE1BQU0saUJBQWlCLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsTUFBTSxDQUFDLENBQUM7Z0JBRTVELElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLENBQUM7b0JBQ3JDLE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsbUJBQW1CLEVBQUUsVUFBVSxFQUFFLElBQUksQ0FBQyxDQUFDO29CQUVsRSxFQUFFLENBQUMsWUFBWSxDQUFDLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxDQUFDO29CQUM3QywwQkFBUyxDQUFDLFVBQVUsQ0FBQyxzQkFBc0IsQ0FBQzt3QkFDMUMsUUFBUSxFQUFFLFFBQVE7d0JBQ2xCLFNBQVMsRUFBRSxVQUFVO3dCQUNyQixXQUFXLEVBQUUsSUFBSTt3QkFDakIsT0FBTyxFQUFFLFlBQVk7cUJBQ3RCLENBQUMsQ0FBQztnQkFDTCxDQUFDO1lBQ0gsQ0FBQztRQUNILENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE9BQU8sSUFBQSx1Q0FBa0IsRUFBQyxNQUFNLENBQUMsQ0FBQztBQUNwQyxDQUFDLENBQUM7QUE1RVcsUUFBQSxZQUFZLGdCQTRFdkIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhJbmZvUGxpc3QsXG4gIHdpdGhFbnRpdGxlbWVudHNQbGlzdCxcbiAgd2l0aFhjb2RlUHJvamVjdCxcbiAgd2l0aFBvZGZpbGVQcm9wZXJ0aWVzLFxuICBJT1NDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IGJ1bmRsZWRTb3VuZHMgfSBmcm9tICcuL3NvdW5kcyc7XG5pbXBvcnQgeyB3aXRoQWxhcm1TaG9ydGN1dHMgfSBmcm9tICcuL3dpdGhBbGFybVNob3J0Y3V0cyc7XG5pbXBvcnQgeyBFeHBvQWxhcm1QbHVnaW5Qcm9wcyB9IGZyb20gJy4vd2l0aEV4cG9BbGFybSc7XG5cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1JT1M6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICAvLyBDb2NvYVBvZHMgcmVhZHMgaXRzIG93biBjb3B5IG9mIHRoZSBtaW5pbXVtIHZlcnNpb25cbiAgY29uZmlnID0gd2l0aFBvZGZpbGVQcm9wZXJ0aWVzKGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzWydpb3MuZGVwbG95bWVudFRhcmdldCddID0gJzI2LjEnO1xuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIGNvbmZpZyA9IHdpdGhJbmZvUGxpc3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uZmlnLm1vZFJlc3VsdHMuTlNBbGFybUtpdFVzYWdlRGVzY3JpcHRpb24gPVxuICAgICAgcHJvcHMuaW9zQWxhcm1Vc2FnZURlc2NyaXB0aW9uID8/XG4gICAgICAnVGhpcyBhcHAgdXNlcyBhbGFybXMgdG8gd2FrZSB5b3UgdXAgYXQgeW91ciBzY2hlZHVsZWQgdGltZXMuJztcblxuICAgIC8vIFRlbGxzIHRoZSBuYXRpdmUgbW9kdWxlIHdoZXJlIHRvIHNhdmUgYWxhcm1zXG4gICAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgICAgY29uZmlnLm1vZFJlc3VsdHMuRXhwb0FsYXJtQXBwR3JvdXAgPSBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXI7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgIGNvbmZpZyA9IHdpdGhFbnRpdGxlbWVudHNQbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IGV4aXN0aW5nR3JvdXBzID0gY29uZmlnLm1vZFJlc3VsdHNbJ2NvbS5hcHBsZS5zZWN1cml0eS5hcHBsaWNhdGlvbi1ncm91cHMnXTtcblxuICAgICAgY29uc3QgZ3JvdXBzOiBzdHJpbmdbXSA9IEFycmF5LmlzQXJyYXkoZXhpc3RpbmdHcm91cHMpID8gKGV4aXN0aW5nR3JvdXBzIGFzIHN0cmluZ1tdKSA6IFtdO1xuXG4gICAgICBpZiAoIWdyb3Vwcy5pbmNsdWRlcyhwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhKSkge1xuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddID0gW1xuICAgICAgICAgIC4uLmdyb3VwcyxcbiAgICAgICAgICBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhLFxuICAgICAgICBdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0pO1xuICB9XG5cbiAgY29uZmlnID0gd2l0aFhjb2RlUHJvamVjdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25zdCB4Y29kZVByb2plY3QgPSBjb25maWcubW9kUmVzdWx0cztcbiAgICBjb25zdCBwcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290O1xuXG4gICAgY29uc3QgYnVpbGRDb25maWd1cmF0aW9ucyA9IHhjb2RlUHJvamVjdC5wYnhYQ0J1aWxkQ29uZmlndXJhdGlvblNlY3Rpb24/LigpO1xuICAgIGlmIChidWlsZENvbmZpZ3VyYXRpb25zKSB7XG4gICAgICBPYmplY3QudmFsdWVzKGJ1aWxkQ29uZmlndXJhdGlvbnMpLmZvckVhY2goKGNvbmZpZzogYW55KSA9PiB7XG4gICAgICAgIGlmIChjb25maWcuYnVpbGRTZXR0aW5ncykge1xuICAgICAgICAgIGNvbmZpZy5idWlsZFNldHRpbmdzLklQSE9ORU9TX0RFUExPWU1FTlRfVEFSR0VUID0gJzI2LjEnO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBzb3VuZHMgPSBidW5kbGVkU291bmRzKHByb3BzKTtcbiAgICBpZiAoc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHRhcmdldE5hbWUgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0TmFtZSB8fCAnQWxhcm1pbmcnO1xuICAgICAgY29uc3QgcGxhdGZvcm1Qcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3Q7XG5cbiAgICAgIGZvciAoY29uc3QgeyBzb3VyY2UsIG5hbWUgfSBvZiBzb3VuZHMpIHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdXJjZSk7XG5cbiAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgY29uc3QgZGVzdFBhdGggPSBwYXRoLmpvaW4ocGxhdGZvcm1Qcm9qZWN0Um9vdCwgdGFyZ2V0TmFtZSwgbmFtZSk7XG5cbiAgICAgICAgICBmcy5jb3B5RmlsZVN5bmMoYWJzb2x1dGVTb3VuZFBhdGgsIGRlc3RQYXRoKTtcbiAgICAgICAgICBJT1NDb25maWcuWGNvZGVVdGlscy5hZGRSZXNvdXJjZUZpbGVUb0dyb3VwKHtcbiAgICAgICAgICAgIGZpbGVwYXRoOiBkZXN0UGF0aCxcbiAgICAgICAgICAgIGdyb3VwTmFtZTogdGFyZ2V0TmFtZSxcbiAgICAgICAgICAgIGlzQnVpbGRGaWxlOiB0cnVlLFxuICAgICAgICAgICAgcHJvamVjdDogeGNvZGVQcm9qZWN0LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgcmV0dXJuIHdpdGhBbGFybVNob3J0Y3V0cyhjb25maWcpO1xufTtcbiJdfQ==