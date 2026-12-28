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
        // AlarmKit's countdowns do without, but StuckActivity.swift starts one of its own
        config.modResults.NSSupportsLiveActivities = true;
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFDN0IscUNBQXlDO0FBQ3pDLDZEQUEwRDtBQUduRCxNQUFNLFlBQVksR0FBdUMsQ0FBQyxNQUFNLEVBQUUsS0FBSyxFQUFFLEVBQUU7SUFDaEYsc0RBQXNEO0lBQ3RELE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ2hELE1BQU0sQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUMsR0FBRyxNQUFNLENBQUM7UUFDbkQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxNQUFNLEdBQUcsSUFBQSw4QkFBYSxFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1FBQ3hDLE1BQU0sQ0FBQyxVQUFVLENBQUMsMEJBQTBCO1lBQzFDLEtBQUssQ0FBQyx3QkFBd0I7Z0JBQzlCLDhEQUE4RCxDQUFDO1FBRWpFLGtGQUFrRjtRQUNsRixNQUFNLENBQUMsVUFBVSxDQUFDLHdCQUF3QixHQUFHLElBQUksQ0FBQztRQUVsRCwrQ0FBK0M7UUFDL0MsSUFBSSxLQUFLLENBQUMscUJBQXFCLEVBQUUsQ0FBQztZQUNoQyxNQUFNLENBQUMsVUFBVSxDQUFDLGlCQUFpQixHQUFHLEtBQUssQ0FBQyxxQkFBcUIsQ0FBQztRQUNwRSxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxJQUFJLEtBQUssQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1FBQ2hDLE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1lBQ2hELE1BQU0sY0FBYyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsdUNBQXVDLENBQUMsQ0FBQztZQUVsRixNQUFNLE1BQU0sR0FBYSxLQUFLLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsQ0FBRSxjQUEyQixDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7WUFFM0YsSUFBSSxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLHFCQUFzQixDQUFDLEVBQUUsQ0FBQztnQkFDbkQsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxHQUFHO29CQUMzRCxHQUFHLE1BQU07b0JBQ1QsS0FBSyxDQUFDLHFCQUFzQjtpQkFDN0IsQ0FBQztZQUNKLENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDLENBQUMsQ0FBQztJQUNMLENBQUM7SUFFRCxNQUFNLEdBQUcsSUFBQSxpQ0FBZ0IsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUMzQyxNQUFNLFlBQVksR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ3ZDLE1BQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxDQUFDO1FBRWxELE1BQU0sbUJBQW1CLEdBQUcsWUFBWSxDQUFDLDhCQUE4QixFQUFFLEVBQUUsQ0FBQztRQUM1RSxJQUFJLG1CQUFtQixFQUFFLENBQUM7WUFDeEIsTUFBTSxDQUFDLE1BQU0sQ0FBQyxtQkFBbUIsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLE1BQVcsRUFBRSxFQUFFO2dCQUN6RCxJQUFJLE1BQU0sQ0FBQyxhQUFhLEVBQUUsQ0FBQztvQkFDekIsTUFBTSxDQUFDLGFBQWEsQ0FBQywwQkFBMEIsR0FBRyxNQUFNLENBQUM7Z0JBQzNELENBQUM7WUFDSCxDQUFDLENBQUMsQ0FBQztRQUNMLENBQUM7UUFFRCxNQUFNLE1BQU0sR0FBRyxJQUFBLHNCQUFhLEVBQUMsS0FBSyxDQUFDLENBQUM7UUFDcEMsSUFBSSxNQUFNLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQ3RCLE1BQU0sVUFBVSxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxJQUFJLFVBQVUsQ0FBQztZQUMvRCxNQUFNLG1CQUFtQixHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLENBQUM7WUFFbEUsS0FBSyxNQUFNLEVBQUUsTUFBTSxFQUFFLElBQUksRUFBRSxJQUFJLE1BQU0sRUFBRSxDQUFDO2dCQUN0QyxNQUFNLGlCQUFpQixHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsV0FBVyxFQUFFLE1BQU0sQ0FBQyxDQUFDO2dCQUU1RCxJQUFJLEVBQUUsQ0FBQyxVQUFVLENBQUMsaUJBQWlCLENBQUMsRUFBRSxDQUFDO29CQUNyQyxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG1CQUFtQixFQUFFLFVBQVUsRUFBRSxJQUFJLENBQUMsQ0FBQztvQkFFbEUsRUFBRSxDQUFDLFlBQVksQ0FBQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFDN0MsMEJBQVMsQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUM7d0JBQzFDLFFBQVEsRUFBRSxRQUFRO3dCQUNsQixTQUFTLEVBQUUsVUFBVTt3QkFDckIsV0FBVyxFQUFFLElBQUk7d0JBQ2pCLE9BQU8sRUFBRSxZQUFZO3FCQUN0QixDQUFDLENBQUM7Z0JBQ0wsQ0FBQztZQUNILENBQUM7UUFDSCxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxPQUFPLElBQUEsdUNBQWtCLEVBQUMsTUFBTSxDQUFDLENBQUM7QUFDcEMsQ0FBQyxDQUFDO0FBL0VXLFFBQUEsWUFBWSxnQkErRXZCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29uZmlnUGx1Z2luLFxuICB3aXRoSW5mb1BsaXN0LFxuICB3aXRoRW50aXRsZW1lbnRzUGxpc3QsXG4gIHdpdGhYY29kZVByb2plY3QsXG4gIHdpdGhQb2RmaWxlUHJvcGVydGllcyxcbiAgSU9TQ29uZmlnLFxufSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBidW5kbGVkU291bmRzIH0gZnJvbSAnLi9zb3VuZHMnO1xuaW1wb3J0IHsgd2l0aEFsYXJtU2hvcnRjdXRzIH0gZnJvbSAnLi93aXRoQWxhcm1TaG9ydGN1dHMnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5leHBvcnQgY29uc3Qgd2l0aEFsYXJtSU9TOiBDb25maWdQbHVnaW48RXhwb0FsYXJtUGx1Z2luUHJvcHM+ID0gKGNvbmZpZywgcHJvcHMpID0+IHtcbiAgLy8gQ29jb2FQb2RzIHJlYWRzIGl0cyBvd24gY29weSBvZiB0aGUgbWluaW11bSB2ZXJzaW9uXG4gIGNvbmZpZyA9IHdpdGhQb2RmaWxlUHJvcGVydGllcyhjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25maWcubW9kUmVzdWx0c1snaW9zLmRlcGxveW1lbnRUYXJnZXQnXSA9ICcyNi4xJztcbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICBjb25maWcgPSB3aXRoSW5mb1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLk5TQWxhcm1LaXRVc2FnZURlc2NyaXB0aW9uID1cbiAgICAgIHByb3BzLmlvc0FsYXJtVXNhZ2VEZXNjcmlwdGlvbiA/P1xuICAgICAgJ1RoaXMgYXBwIHVzZXMgYWxhcm1zIHRvIHdha2UgeW91IHVwIGF0IHlvdXIgc2NoZWR1bGVkIHRpbWVzLic7XG5cbiAgICAvLyBBbGFybUtpdCdzIGNvdW50ZG93bnMgZG8gd2l0aG91dCwgYnV0IFN0dWNrQWN0aXZpdHkuc3dpZnQgc3RhcnRzIG9uZSBvZiBpdHMgb3duXG4gICAgY29uZmlnLm1vZFJlc3VsdHMuTlNTdXBwb3J0c0xpdmVBY3Rpdml0aWVzID0gdHJ1ZTtcblxuICAgIC8vIFRlbGxzIHRoZSBuYXRpdmUgbW9kdWxlIHdoZXJlIHRvIHNhdmUgYWxhcm1zXG4gICAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgICAgY29uZmlnLm1vZFJlc3VsdHMuRXhwb0FsYXJtQXBwR3JvdXAgPSBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXI7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgIGNvbmZpZyA9IHdpdGhFbnRpdGxlbWVudHNQbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IGV4aXN0aW5nR3JvdXBzID0gY29uZmlnLm1vZFJlc3VsdHNbJ2NvbS5hcHBsZS5zZWN1cml0eS5hcHBsaWNhdGlvbi1ncm91cHMnXTtcblxuICAgICAgY29uc3QgZ3JvdXBzOiBzdHJpbmdbXSA9IEFycmF5LmlzQXJyYXkoZXhpc3RpbmdHcm91cHMpID8gKGV4aXN0aW5nR3JvdXBzIGFzIHN0cmluZ1tdKSA6IFtdO1xuXG4gICAgICBpZiAoIWdyb3Vwcy5pbmNsdWRlcyhwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhKSkge1xuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddID0gW1xuICAgICAgICAgIC4uLmdyb3VwcyxcbiAgICAgICAgICBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhLFxuICAgICAgICBdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0pO1xuICB9XG5cbiAgY29uZmlnID0gd2l0aFhjb2RlUHJvamVjdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25zdCB4Y29kZVByb2plY3QgPSBjb25maWcubW9kUmVzdWx0cztcbiAgICBjb25zdCBwcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnByb2plY3RSb290O1xuXG4gICAgY29uc3QgYnVpbGRDb25maWd1cmF0aW9ucyA9IHhjb2RlUHJvamVjdC5wYnhYQ0J1aWxkQ29uZmlndXJhdGlvblNlY3Rpb24/LigpO1xuICAgIGlmIChidWlsZENvbmZpZ3VyYXRpb25zKSB7XG4gICAgICBPYmplY3QudmFsdWVzKGJ1aWxkQ29uZmlndXJhdGlvbnMpLmZvckVhY2goKGNvbmZpZzogYW55KSA9PiB7XG4gICAgICAgIGlmIChjb25maWcuYnVpbGRTZXR0aW5ncykge1xuICAgICAgICAgIGNvbmZpZy5idWlsZFNldHRpbmdzLklQSE9ORU9TX0RFUExPWU1FTlRfVEFSR0VUID0gJzI2LjEnO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBzb3VuZHMgPSBidW5kbGVkU291bmRzKHByb3BzKTtcbiAgICBpZiAoc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHRhcmdldE5hbWUgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0TmFtZSB8fCAnQWxhcm1pbmcnO1xuICAgICAgY29uc3QgcGxhdGZvcm1Qcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3Q7XG5cbiAgICAgIGZvciAoY29uc3QgeyBzb3VyY2UsIG5hbWUgfSBvZiBzb3VuZHMpIHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdXJjZSk7XG5cbiAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgY29uc3QgZGVzdFBhdGggPSBwYXRoLmpvaW4ocGxhdGZvcm1Qcm9qZWN0Um9vdCwgdGFyZ2V0TmFtZSwgbmFtZSk7XG5cbiAgICAgICAgICBmcy5jb3B5RmlsZVN5bmMoYWJzb2x1dGVTb3VuZFBhdGgsIGRlc3RQYXRoKTtcbiAgICAgICAgICBJT1NDb25maWcuWGNvZGVVdGlscy5hZGRSZXNvdXJjZUZpbGVUb0dyb3VwKHtcbiAgICAgICAgICAgIGZpbGVwYXRoOiBkZXN0UGF0aCxcbiAgICAgICAgICAgIGdyb3VwTmFtZTogdGFyZ2V0TmFtZSxcbiAgICAgICAgICAgIGlzQnVpbGRGaWxlOiB0cnVlLFxuICAgICAgICAgICAgcHJvamVjdDogeGNvZGVQcm9qZWN0LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgcmV0dXJuIHdpdGhBbGFybVNob3J0Y3V0cyhjb25maWcpO1xufTtcbiJdfQ==