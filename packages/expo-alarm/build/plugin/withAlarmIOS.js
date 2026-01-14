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
    // Set iOS deployment target in Podfile.properties.json (required for CocoaPods)
    config = (0, config_plugins_1.withPodfileProperties)(config, (config) => {
        config.modResults['ios.deploymentTarget'] = '26.0';
        return config;
    });
    // Add NSAlarmKitUsageDescription to Info.plist
    config = (0, config_plugins_1.withInfoPlist)(config, (config) => {
        config.modResults.NSAlarmKitUsageDescription =
            props.iosAlarmUsageDescription ??
                'This app uses alarms to wake you up at your scheduled times.';
        return config;
    });
    // Add App Groups entitlement if specified
    if (props.iosAppGroupIdentifier) {
        config = (0, config_plugins_1.withEntitlementsPlist)(config, (config) => {
            const existingGroups = config.modResults['com.apple.security.application-groups'];
            // Ensure groups is an array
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
    // Copy sound files to Xcode project and set minimum iOS version
    config = (0, config_plugins_1.withXcodeProject)(config, (config) => {
        const xcodeProject = config.modResults;
        const projectRoot = config.modRequest.projectRoot;
        // Update build settings for all configurations
        const buildConfigurations = xcodeProject.pbxXCBuildConfigurationSection?.();
        if (buildConfigurations) {
            Object.values(buildConfigurations).forEach((config) => {
                if (config.buildSettings) {
                    config.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '26.0';
                }
            });
        }
        // Copy sound files to iOS project if specified
        if (props.sounds && props.sounds.length > 0) {
            const targetName = config.modRequest.projectName || 'Alarming';
            const platformProjectRoot = config.modRequest.platformProjectRoot;
            for (const soundPath of props.sounds) {
                const absoluteSoundPath = path.resolve(projectRoot, soundPath);
                if (fs.existsSync(absoluteSoundPath)) {
                    const fileName = path.basename(absoluteSoundPath);
                    const destPath = path.join(platformProjectRoot, targetName, fileName);
                    // Copy file to iOS project directory
                    fs.copyFileSync(absoluteSoundPath, destPath);
                    // Add to Xcode project's Resources group using Expo's utility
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFHdEIsTUFBTSxZQUFZLEdBQXVDLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxFQUFFO0lBQ2hGLGdGQUFnRjtJQUNoRixNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUNoRCxNQUFNLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDLEdBQUcsTUFBTSxDQUFDO1FBQ25ELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsK0NBQStDO0lBQy9DLE1BQU0sR0FBRyxJQUFBLDhCQUFhLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDeEMsTUFBTSxDQUFDLFVBQVUsQ0FBQywwQkFBMEI7WUFDMUMsS0FBSyxDQUFDLHdCQUF3QjtnQkFDOUIsOERBQThELENBQUM7UUFFakUsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCwwQ0FBMEM7SUFDMUMsSUFBSSxLQUFLLENBQUMscUJBQXFCLEVBQUUsQ0FBQztRQUNoQyxNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUNoRCxNQUFNLGNBQWMsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLHVDQUF1QyxDQUFDLENBQUM7WUFFbEYsNEJBQTRCO1lBQzVCLE1BQU0sTUFBTSxHQUFhLEtBQUssQ0FBQyxPQUFPLENBQUMsY0FBYyxDQUFDLENBQUMsQ0FBQyxDQUFFLGNBQTJCLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQztZQUUzRixJQUFJLENBQUMsTUFBTSxDQUFDLFFBQVEsQ0FBQyxLQUFLLENBQUMscUJBQXNCLENBQUMsRUFBRSxDQUFDO2dCQUNuRCxNQUFNLENBQUMsVUFBVSxDQUFDLHVDQUF1QyxDQUFDLEdBQUc7b0JBQzNELEdBQUcsTUFBTTtvQkFDVCxLQUFLLENBQUMscUJBQXNCO2lCQUM3QixDQUFDO1lBQ0osQ0FBQztZQUVELE9BQU8sTUFBTSxDQUFDO1FBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBQ0wsQ0FBQztJQUVELGdFQUFnRTtJQUNoRSxNQUFNLEdBQUcsSUFBQSxpQ0FBZ0IsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUMzQyxNQUFNLFlBQVksR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDO1FBQ3ZDLE1BQU0sV0FBVyxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxDQUFDO1FBRWxELCtDQUErQztRQUMvQyxNQUFNLG1CQUFtQixHQUFHLFlBQVksQ0FBQyw4QkFBOEIsRUFBRSxFQUFFLENBQUM7UUFDNUUsSUFBSSxtQkFBbUIsRUFBRSxDQUFDO1lBQ3hCLE1BQU0sQ0FBQyxNQUFNLENBQUMsbUJBQW1CLENBQUMsQ0FBQyxPQUFPLENBQUMsQ0FBQyxNQUFXLEVBQUUsRUFBRTtnQkFDekQsSUFBSSxNQUFNLENBQUMsYUFBYSxFQUFFLENBQUM7b0JBQ3pCLE1BQU0sQ0FBQyxhQUFhLENBQUMsMEJBQTBCLEdBQUcsTUFBTSxDQUFDO2dCQUMzRCxDQUFDO1lBQ0gsQ0FBQyxDQUFDLENBQUM7UUFDTCxDQUFDO1FBRUQsK0NBQStDO1FBQy9DLElBQUksS0FBSyxDQUFDLE1BQU0sSUFBSSxLQUFLLENBQUMsTUFBTSxDQUFDLE1BQU0sR0FBRyxDQUFDLEVBQUUsQ0FBQztZQUM1QyxNQUFNLFVBQVUsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsSUFBSSxVQUFVLENBQUM7WUFDL0QsTUFBTSxtQkFBbUIsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLG1CQUFtQixDQUFDO1lBRWxFLEtBQUssTUFBTSxTQUFTLElBQUksS0FBSyxDQUFDLE1BQU0sRUFBRSxDQUFDO2dCQUNyQyxNQUFNLGlCQUFpQixHQUFHLElBQUksQ0FBQyxPQUFPLENBQUMsV0FBVyxFQUFFLFNBQVMsQ0FBQyxDQUFDO2dCQUUvRCxJQUFJLEVBQUUsQ0FBQyxVQUFVLENBQUMsaUJBQWlCLENBQUMsRUFBRSxDQUFDO29CQUNyQyxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxDQUFDLGlCQUFpQixDQUFDLENBQUM7b0JBQ2xELE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxJQUFJLENBQUMsbUJBQW1CLEVBQUUsVUFBVSxFQUFFLFFBQVEsQ0FBQyxDQUFDO29CQUV0RSxxQ0FBcUM7b0JBQ3JDLEVBQUUsQ0FBQyxZQUFZLENBQUMsaUJBQWlCLEVBQUUsUUFBUSxDQUFDLENBQUM7b0JBRTdDLDhEQUE4RDtvQkFDOUQsMEJBQVMsQ0FBQyxVQUFVLENBQUMsc0JBQXNCLENBQUM7d0JBQzFDLFFBQVEsRUFBRSxRQUFRO3dCQUNsQixTQUFTLEVBQUUsVUFBVTt3QkFDckIsV0FBVyxFQUFFLElBQUk7d0JBQ2pCLE9BQU8sRUFBRSxZQUFZO3FCQUN0QixDQUFDLENBQUM7Z0JBQ0wsQ0FBQztZQUNILENBQUM7UUFDSCxDQUFDO1FBRUQsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCxPQUFPLE1BQU0sQ0FBQztBQUNoQixDQUFDLENBQUM7QUFoRlcsUUFBQSxZQUFZLGdCQWdGdkIiLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQge1xuICBDb25maWdQbHVnaW4sXG4gIHdpdGhJbmZvUGxpc3QsXG4gIHdpdGhFbnRpdGxlbWVudHNQbGlzdCxcbiAgd2l0aFhjb2RlUHJvamVjdCxcbiAgd2l0aFBvZGZpbGVQcm9wZXJ0aWVzLFxuICBJT1NDb25maWcsXG59IGZyb20gJ2V4cG8vY29uZmlnLXBsdWdpbnMnO1xuaW1wb3J0ICogYXMgZnMgZnJvbSAnZnMnO1xuaW1wb3J0ICogYXMgcGF0aCBmcm9tICdwYXRoJztcbmltcG9ydCB7IEV4cG9BbGFybVBsdWdpblByb3BzIH0gZnJvbSAnLi93aXRoRXhwb0FsYXJtJztcblxuZXhwb3J0IGNvbnN0IHdpdGhBbGFybUlPUzogQ29uZmlnUGx1Z2luPEV4cG9BbGFybVBsdWdpblByb3BzPiA9IChjb25maWcsIHByb3BzKSA9PiB7XG4gIC8vIFNldCBpT1MgZGVwbG95bWVudCB0YXJnZXQgaW4gUG9kZmlsZS5wcm9wZXJ0aWVzLmpzb24gKHJlcXVpcmVkIGZvciBDb2NvYVBvZHMpXG4gIGNvbmZpZyA9IHdpdGhQb2RmaWxlUHJvcGVydGllcyhjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25maWcubW9kUmVzdWx0c1snaW9zLmRlcGxveW1lbnRUYXJnZXQnXSA9ICcyNi4wJztcbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICAvLyBBZGQgTlNBbGFybUtpdFVzYWdlRGVzY3JpcHRpb24gdG8gSW5mby5wbGlzdFxuICBjb25maWcgPSB3aXRoSW5mb1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzLk5TQWxhcm1LaXRVc2FnZURlc2NyaXB0aW9uID1cbiAgICAgIHByb3BzLmlvc0FsYXJtVXNhZ2VEZXNjcmlwdGlvbiA/P1xuICAgICAgJ1RoaXMgYXBwIHVzZXMgYWxhcm1zIHRvIHdha2UgeW91IHVwIGF0IHlvdXIgc2NoZWR1bGVkIHRpbWVzLic7XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICAvLyBBZGQgQXBwIEdyb3VwcyBlbnRpdGxlbWVudCBpZiBzcGVjaWZpZWRcbiAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgIGNvbmZpZyA9IHdpdGhFbnRpdGxlbWVudHNQbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IGV4aXN0aW5nR3JvdXBzID0gY29uZmlnLm1vZFJlc3VsdHNbJ2NvbS5hcHBsZS5zZWN1cml0eS5hcHBsaWNhdGlvbi1ncm91cHMnXTtcblxuICAgICAgLy8gRW5zdXJlIGdyb3VwcyBpcyBhbiBhcnJheVxuICAgICAgY29uc3QgZ3JvdXBzOiBzdHJpbmdbXSA9IEFycmF5LmlzQXJyYXkoZXhpc3RpbmdHcm91cHMpID8gKGV4aXN0aW5nR3JvdXBzIGFzIHN0cmluZ1tdKSA6IFtdO1xuXG4gICAgICBpZiAoIWdyb3Vwcy5pbmNsdWRlcyhwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhKSkge1xuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddID0gW1xuICAgICAgICAgIC4uLmdyb3VwcyxcbiAgICAgICAgICBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhLFxuICAgICAgICBdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBYY29kZSBwcm9qZWN0IGFuZCBzZXQgbWluaW11bSBpT1MgdmVyc2lvblxuICBjb25maWcgPSB3aXRoWGNvZGVQcm9qZWN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IHhjb2RlUHJvamVjdCA9IGNvbmZpZy5tb2RSZXN1bHRzO1xuICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG5cbiAgICAvLyBVcGRhdGUgYnVpbGQgc2V0dGluZ3MgZm9yIGFsbCBjb25maWd1cmF0aW9uc1xuICAgIGNvbnN0IGJ1aWxkQ29uZmlndXJhdGlvbnMgPSB4Y29kZVByb2plY3QucGJ4WENCdWlsZENvbmZpZ3VyYXRpb25TZWN0aW9uPy4oKTtcbiAgICBpZiAoYnVpbGRDb25maWd1cmF0aW9ucykge1xuICAgICAgT2JqZWN0LnZhbHVlcyhidWlsZENvbmZpZ3VyYXRpb25zKS5mb3JFYWNoKChjb25maWc6IGFueSkgPT4ge1xuICAgICAgICBpZiAoY29uZmlnLmJ1aWxkU2V0dGluZ3MpIHtcbiAgICAgICAgICBjb25maWcuYnVpbGRTZXR0aW5ncy5JUEhPTkVPU19ERVBMT1lNRU5UX1RBUkdFVCA9ICcyNi4wJztcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBpT1MgcHJvamVjdCBpZiBzcGVjaWZpZWRcbiAgICBpZiAocHJvcHMuc291bmRzICYmIHByb3BzLnNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXROYW1lID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICAgIGNvbnN0IHBsYXRmb3JtUHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290O1xuXG4gICAgICBmb3IgKGNvbnN0IHNvdW5kUGF0aCBvZiBwcm9wcy5zb3VuZHMpIHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdW5kUGF0aCk7XG5cbiAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBwYXRoLmJhc2VuYW1lKGFic29sdXRlU291bmRQYXRoKTtcbiAgICAgICAgICBjb25zdCBkZXN0UGF0aCA9IHBhdGguam9pbihwbGF0Zm9ybVByb2plY3RSb290LCB0YXJnZXROYW1lLCBmaWxlTmFtZSk7XG5cbiAgICAgICAgICAvLyBDb3B5IGZpbGUgdG8gaU9TIHByb2plY3QgZGlyZWN0b3J5XG4gICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG5cbiAgICAgICAgICAvLyBBZGQgdG8gWGNvZGUgcHJvamVjdCdzIFJlc291cmNlcyBncm91cCB1c2luZyBFeHBvJ3MgdXRpbGl0eVxuICAgICAgICAgIElPU0NvbmZpZy5YY29kZVV0aWxzLmFkZFJlc291cmNlRmlsZVRvR3JvdXAoe1xuICAgICAgICAgICAgZmlsZXBhdGg6IGRlc3RQYXRoLFxuICAgICAgICAgICAgZ3JvdXBOYW1lOiB0YXJnZXROYW1lLFxuICAgICAgICAgICAgaXNCdWlsZEZpbGU6IHRydWUsXG4gICAgICAgICAgICBwcm9qZWN0OiB4Y29kZVByb2plY3QsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==