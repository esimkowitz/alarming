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
        if (props.sounds && props.sounds.length > 0) {
            const targetName = config.modRequest.projectName || 'Alarming';
            const platformProjectRoot = config.modRequest.platformProjectRoot;
            for (const soundPath of props.sounds) {
                const absoluteSoundPath = path.resolve(projectRoot, soundPath);
                if (fs.existsSync(absoluteSoundPath)) {
                    const fileName = path.basename(absoluteSoundPath);
                    const destPath = path.join(platformProjectRoot, targetName, fileName);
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFHdEIsTUFBTSxZQUFZLEdBQXVDLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxFQUFFO0lBQ2hGLHNEQUFzRDtJQUN0RCxNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUNoRCxNQUFNLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDLEdBQUcsTUFBTSxDQUFDO1FBQ25ELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsTUFBTSxHQUFHLElBQUEsOEJBQWEsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUN4QyxNQUFNLENBQUMsVUFBVSxDQUFDLDBCQUEwQjtZQUMxQyxLQUFLLENBQUMsd0JBQXdCO2dCQUM5Qiw4REFBOEQsQ0FBQztRQUVqRSwrQ0FBK0M7UUFDL0MsSUFBSSxLQUFLLENBQUMscUJBQXFCLEVBQUUsQ0FBQztZQUNoQyxNQUFNLENBQUMsVUFBVSxDQUFDLGlCQUFpQixHQUFHLEtBQUssQ0FBQyxxQkFBcUIsQ0FBQztRQUNwRSxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxJQUFJLEtBQUssQ0FBQyxxQkFBcUIsRUFBRSxDQUFDO1FBQ2hDLE1BQU0sR0FBRyxJQUFBLHNDQUFxQixFQUFDLE1BQU0sRUFBRSxDQUFDLE1BQU0sRUFBRSxFQUFFO1lBQ2hELE1BQU0sY0FBYyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsdUNBQXVDLENBQUMsQ0FBQztZQUVsRixNQUFNLE1BQU0sR0FBYSxLQUFLLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsQ0FBRSxjQUEyQixDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7WUFFM0YsSUFBSSxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLHFCQUFzQixDQUFDLEVBQUUsQ0FBQztnQkFDbkQsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxHQUFHO29CQUMzRCxHQUFHLE1BQU07b0JBQ1QsS0FBSyxDQUFDLHFCQUFzQjtpQkFDN0IsQ0FBQztZQUNKLENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDLENBQUMsQ0FBQztJQUNMLENBQUM7SUFFRCxNQUFNLEdBQUcsSUFBQSxpQ0FBZ0IsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUMzQyxNQUFNLFlBQVksR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ3ZDLE1BQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxDQUFDO1FBRWxELE1BQU0sbUJBQW1CLEdBQUcsWUFBWSxDQUFDLDhCQUE4QixFQUFFLEVBQUUsQ0FBQztRQUM1RSxJQUFJLG1CQUFtQixFQUFFLENBQUM7WUFDeEIsTUFBTSxDQUFDLE1BQU0sQ0FBQyxtQkFBbUIsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLE1BQVcsRUFBRSxFQUFFO2dCQUN6RCxJQUFJLE1BQU0sQ0FBQyxhQUFhLEVBQUUsQ0FBQztvQkFDekIsTUFBTSxDQUFDLGFBQWEsQ0FBQywwQkFBMEIsR0FBRyxNQUFNLENBQUM7Z0JBQzNELENBQUM7WUFDSCxDQUFDLENBQUMsQ0FBQztRQUNMLENBQUM7UUFFRCxJQUFJLEtBQUssQ0FBQyxNQUFNLElBQUksS0FBSyxDQUFDLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7WUFDNUMsTUFBTSxVQUFVLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLElBQUksVUFBVSxDQUFDO1lBQy9ELE1BQU0sbUJBQW1CLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxtQkFBbUIsQ0FBQztZQUVsRSxLQUFLLE1BQU0sU0FBUyxJQUFJLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDckMsTUFBTSxpQkFBaUIsR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFdBQVcsRUFBRSxTQUFTLENBQUMsQ0FBQztnQkFFL0QsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsQ0FBQztvQkFDckMsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQyxpQkFBaUIsQ0FBQyxDQUFDO29CQUNsRCxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG1CQUFtQixFQUFFLFVBQVUsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFFdEUsRUFBRSxDQUFDLFlBQVksQ0FBQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFDN0MsMEJBQVMsQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUM7d0JBQzFDLFFBQVEsRUFBRSxRQUFRO3dCQUNsQixTQUFTLEVBQUUsVUFBVTt3QkFDckIsV0FBVyxFQUFFLElBQUk7d0JBQ2pCLE9BQU8sRUFBRSxZQUFZO3FCQUN0QixDQUFDLENBQUM7Z0JBQ0wsQ0FBQztZQUNILENBQUM7UUFDSCxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxPQUFPLE1BQU0sQ0FBQztBQUNoQixDQUFDLENBQUM7QUE1RVcsUUFBQSxZQUFZLGdCQTRFdkIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhJbmZvUGxpc3QsXG4gIHdpdGhFbnRpdGxlbWVudHNQbGlzdCxcbiAgd2l0aFhjb2RlUHJvamVjdCxcbiAgd2l0aFBvZGZpbGVQcm9wZXJ0aWVzLFxuICBJT1NDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUlPUzogQ29uZmlnUGx1Z2luPEV4cG9BbGFybVBsdWdpblByb3BzPiA9IChjb25maWcsIHByb3BzKSA9PiB7XG4gIC8vIENvY29hUG9kcyByZWFkcyBpdHMgb3duIGNvcHkgb2YgdGhlIG1pbmltdW0gdmVyc2lvblxuICBjb25maWcgPSB3aXRoUG9kZmlsZVByb3BlcnRpZXMoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uZmlnLm1vZFJlc3VsdHNbJ2lvcy5kZXBsb3ltZW50VGFyZ2V0J10gPSAnMjYuMSc7XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgY29uZmlnID0gd2l0aEluZm9QbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25maWcubW9kUmVzdWx0cy5OU0FsYXJtS2l0VXNhZ2VEZXNjcmlwdGlvbiA9XG4gICAgICBwcm9wcy5pb3NBbGFybVVzYWdlRGVzY3JpcHRpb24gPz9cbiAgICAgICdUaGlzIGFwcCB1c2VzIGFsYXJtcyB0byB3YWtlIHlvdSB1cCBhdCB5b3VyIHNjaGVkdWxlZCB0aW1lcy4nO1xuXG4gICAgLy8gVGVsbHMgdGhlIG5hdGl2ZSBtb2R1bGUgd2hlcmUgdG8gc2F2ZSBhbGFybXNcbiAgICBpZiAocHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyKSB7XG4gICAgICBjb25maWcubW9kUmVzdWx0cy5FeHBvQWxhcm1BcHBHcm91cCA9IHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcjtcbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICBpZiAocHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyKSB7XG4gICAgY29uZmlnID0gd2l0aEVudGl0bGVtZW50c1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgICAgY29uc3QgZXhpc3RpbmdHcm91cHMgPSBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddO1xuXG4gICAgICBjb25zdCBncm91cHM6IHN0cmluZ1tdID0gQXJyYXkuaXNBcnJheShleGlzdGluZ0dyb3VwcykgPyAoZXhpc3RpbmdHcm91cHMgYXMgc3RyaW5nW10pIDogW107XG5cbiAgICAgIGlmICghZ3JvdXBzLmluY2x1ZGVzKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllciEpKSB7XG4gICAgICAgIGNvbmZpZy5tb2RSZXN1bHRzWydjb20uYXBwbGUuc2VjdXJpdHkuYXBwbGljYXRpb24tZ3JvdXBzJ10gPSBbXG4gICAgICAgICAgLi4uZ3JvdXBzLFxuICAgICAgICAgIHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllciEsXG4gICAgICAgIF07XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBjb25maWc7XG4gICAgfSk7XG4gIH1cblxuICBjb25maWcgPSB3aXRoWGNvZGVQcm9qZWN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IHhjb2RlUHJvamVjdCA9IGNvbmZpZy5tb2RSZXN1bHRzO1xuICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG5cbiAgICBjb25zdCBidWlsZENvbmZpZ3VyYXRpb25zID0geGNvZGVQcm9qZWN0LnBieFhDQnVpbGRDb25maWd1cmF0aW9uU2VjdGlvbj8uKCk7XG4gICAgaWYgKGJ1aWxkQ29uZmlndXJhdGlvbnMpIHtcbiAgICAgIE9iamVjdC52YWx1ZXMoYnVpbGRDb25maWd1cmF0aW9ucykuZm9yRWFjaCgoY29uZmlnOiBhbnkpID0+IHtcbiAgICAgICAgaWYgKGNvbmZpZy5idWlsZFNldHRpbmdzKSB7XG4gICAgICAgICAgY29uZmlnLmJ1aWxkU2V0dGluZ3MuSVBIT05FT1NfREVQTE9ZTUVOVF9UQVJHRVQgPSAnMjYuMSc7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmIChwcm9wcy5zb3VuZHMgJiYgcHJvcHMuc291bmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHRhcmdldE5hbWUgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0TmFtZSB8fCAnQWxhcm1pbmcnO1xuICAgICAgY29uc3QgcGxhdGZvcm1Qcm9qZWN0Um9vdCA9IGNvbmZpZy5tb2RSZXF1ZXN0LnBsYXRmb3JtUHJvamVjdFJvb3Q7XG5cbiAgICAgIGZvciAoY29uc3Qgc291bmRQYXRoIG9mIHByb3BzLnNvdW5kcykge1xuICAgICAgICBjb25zdCBhYnNvbHV0ZVNvdW5kUGF0aCA9IHBhdGgucmVzb2x2ZShwcm9qZWN0Um9vdCwgc291bmRQYXRoKTtcblxuICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCkpIHtcbiAgICAgICAgICBjb25zdCBmaWxlTmFtZSA9IHBhdGguYmFzZW5hbWUoYWJzb2x1dGVTb3VuZFBhdGgpO1xuICAgICAgICAgIGNvbnN0IGRlc3RQYXRoID0gcGF0aC5qb2luKHBsYXRmb3JtUHJvamVjdFJvb3QsIHRhcmdldE5hbWUsIGZpbGVOYW1lKTtcblxuICAgICAgICAgIGZzLmNvcHlGaWxlU3luYyhhYnNvbHV0ZVNvdW5kUGF0aCwgZGVzdFBhdGgpO1xuICAgICAgICAgIElPU0NvbmZpZy5YY29kZVV0aWxzLmFkZFJlc291cmNlRmlsZVRvR3JvdXAoe1xuICAgICAgICAgICAgZmlsZXBhdGg6IGRlc3RQYXRoLFxuICAgICAgICAgICAgZ3JvdXBOYW1lOiB0YXJnZXROYW1lLFxuICAgICAgICAgICAgaXNCdWlsZEZpbGU6IHRydWUsXG4gICAgICAgICAgICBwcm9qZWN0OiB4Y29kZVByb2plY3QsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==