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
        config.modResults['ios.deploymentTarget'] = '26.1';
        return config;
    });
    // Add NSAlarmKitUsageDescription to Info.plist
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
                    config.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '26.1';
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFHdEIsTUFBTSxZQUFZLEdBQXVDLENBQUMsTUFBTSxFQUFFLEtBQUssRUFBRSxFQUFFO0lBQ2hGLGdGQUFnRjtJQUNoRixNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUNoRCxNQUFNLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDLEdBQUcsTUFBTSxDQUFDO1FBQ25ELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsK0NBQStDO0lBQy9DLE1BQU0sR0FBRyxJQUFBLDhCQUFhLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDeEMsTUFBTSxDQUFDLFVBQVUsQ0FBQywwQkFBMEI7WUFDMUMsS0FBSyxDQUFDLHdCQUF3QjtnQkFDOUIsOERBQThELENBQUM7UUFFakUsK0NBQStDO1FBQy9DLElBQUksS0FBSyxDQUFDLHFCQUFxQixFQUFFLENBQUM7WUFDaEMsTUFBTSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsR0FBRyxLQUFLLENBQUMscUJBQXFCLENBQUM7UUFDcEUsQ0FBQztRQUVELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsMENBQTBDO0lBQzFDLElBQUksS0FBSyxDQUFDLHFCQUFxQixFQUFFLENBQUM7UUFDaEMsTUFBTSxHQUFHLElBQUEsc0NBQXFCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7WUFDaEQsTUFBTSxjQUFjLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxDQUFDO1lBRWxGLDRCQUE0QjtZQUM1QixNQUFNLE1BQU0sR0FBYSxLQUFLLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQyxDQUFDLENBQUMsQ0FBRSxjQUEyQixDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUM7WUFFM0YsSUFBSSxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLHFCQUFzQixDQUFDLEVBQUUsQ0FBQztnQkFDbkQsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxHQUFHO29CQUMzRCxHQUFHLE1BQU07b0JBQ1QsS0FBSyxDQUFDLHFCQUFzQjtpQkFDN0IsQ0FBQztZQUNKLENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDLENBQUMsQ0FBQztJQUNMLENBQUM7SUFFRCxnRUFBZ0U7SUFDaEUsTUFBTSxHQUFHLElBQUEsaUNBQWdCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDM0MsTUFBTSxZQUFZLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUN2QyxNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQztRQUVsRCwrQ0FBK0M7UUFDL0MsTUFBTSxtQkFBbUIsR0FBRyxZQUFZLENBQUMsOEJBQThCLEVBQUUsRUFBRSxDQUFDO1FBQzVFLElBQUksbUJBQW1CLEVBQUUsQ0FBQztZQUN4QixNQUFNLENBQUMsTUFBTSxDQUFDLG1CQUFtQixDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsTUFBVyxFQUFFLEVBQUU7Z0JBQ3pELElBQUksTUFBTSxDQUFDLGFBQWEsRUFBRSxDQUFDO29CQUN6QixNQUFNLENBQUMsYUFBYSxDQUFDLDBCQUEwQixHQUFHLE1BQU0sQ0FBQztnQkFDM0QsQ0FBQztZQUNILENBQUMsQ0FBQyxDQUFDO1FBQ0wsQ0FBQztRQUVELCtDQUErQztRQUMvQyxJQUFJLEtBQUssQ0FBQyxNQUFNLElBQUksS0FBSyxDQUFDLE1BQU0sQ0FBQyxNQUFNLEdBQUcsQ0FBQyxFQUFFLENBQUM7WUFDNUMsTUFBTSxVQUFVLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxXQUFXLElBQUksVUFBVSxDQUFDO1lBQy9ELE1BQU0sbUJBQW1CLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQyxtQkFBbUIsQ0FBQztZQUVsRSxLQUFLLE1BQU0sU0FBUyxJQUFJLEtBQUssQ0FBQyxNQUFNLEVBQUUsQ0FBQztnQkFDckMsTUFBTSxpQkFBaUIsR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLFdBQVcsRUFBRSxTQUFTLENBQUMsQ0FBQztnQkFFL0QsSUFBSSxFQUFFLENBQUMsVUFBVSxDQUFDLGlCQUFpQixDQUFDLEVBQUUsQ0FBQztvQkFDckMsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsQ0FBQyxpQkFBaUIsQ0FBQyxDQUFDO29CQUNsRCxNQUFNLFFBQVEsR0FBRyxJQUFJLENBQUMsSUFBSSxDQUFDLG1CQUFtQixFQUFFLFVBQVUsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFFdEUscUNBQXFDO29CQUNyQyxFQUFFLENBQUMsWUFBWSxDQUFDLGlCQUFpQixFQUFFLFFBQVEsQ0FBQyxDQUFDO29CQUU3Qyw4REFBOEQ7b0JBQzlELDBCQUFTLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDO3dCQUMxQyxRQUFRLEVBQUUsUUFBUTt3QkFDbEIsU0FBUyxFQUFFLFVBQVU7d0JBQ3JCLFdBQVcsRUFBRSxJQUFJO3dCQUNqQixPQUFPLEVBQUUsWUFBWTtxQkFDdEIsQ0FBQyxDQUFDO2dCQUNMLENBQUM7WUFDSCxDQUFDO1FBQ0gsQ0FBQztRQUVELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsT0FBTyxNQUFNLENBQUM7QUFDaEIsQ0FBQyxDQUFDO0FBckZXLFFBQUEsWUFBWSxnQkFxRnZCIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQ29uZmlnUGx1Z2luLFxuICB3aXRoSW5mb1BsaXN0LFxuICB3aXRoRW50aXRsZW1lbnRzUGxpc3QsXG4gIHdpdGhYY29kZVByb2plY3QsXG4gIHdpdGhQb2RmaWxlUHJvcGVydGllcyxcbiAgSU9TQ29uZmlnLFxufSBmcm9tICdleHBvL2NvbmZpZy1wbHVnaW5zJztcbmltcG9ydCAqIGFzIGZzIGZyb20gJ2ZzJztcbmltcG9ydCAqIGFzIHBhdGggZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBFeHBvQWxhcm1QbHVnaW5Qcm9wcyB9IGZyb20gJy4vd2l0aEV4cG9BbGFybSc7XG5cbmV4cG9ydCBjb25zdCB3aXRoQWxhcm1JT1M6IENvbmZpZ1BsdWdpbjxFeHBvQWxhcm1QbHVnaW5Qcm9wcz4gPSAoY29uZmlnLCBwcm9wcykgPT4ge1xuICAvLyBTZXQgaU9TIGRlcGxveW1lbnQgdGFyZ2V0IGluIFBvZGZpbGUucHJvcGVydGllcy5qc29uIChyZXF1aXJlZCBmb3IgQ29jb2FQb2RzKVxuICBjb25maWcgPSB3aXRoUG9kZmlsZVByb3BlcnRpZXMoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uZmlnLm1vZFJlc3VsdHNbJ2lvcy5kZXBsb3ltZW50VGFyZ2V0J10gPSAnMjYuMSc7XG4gICAgcmV0dXJuIGNvbmZpZztcbiAgfSk7XG5cbiAgLy8gQWRkIE5TQWxhcm1LaXRVc2FnZURlc2NyaXB0aW9uIHRvIEluZm8ucGxpc3RcbiAgY29uZmlnID0gd2l0aEluZm9QbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICBjb25maWcubW9kUmVzdWx0cy5OU0FsYXJtS2l0VXNhZ2VEZXNjcmlwdGlvbiA9XG4gICAgICBwcm9wcy5pb3NBbGFybVVzYWdlRGVzY3JpcHRpb24gPz9cbiAgICAgICdUaGlzIGFwcCB1c2VzIGFsYXJtcyB0byB3YWtlIHlvdSB1cCBhdCB5b3VyIHNjaGVkdWxlZCB0aW1lcy4nO1xuXG4gICAgLy8gVGVsbHMgdGhlIG5hdGl2ZSBtb2R1bGUgd2hlcmUgdG8gc2F2ZSBhbGFybXNcbiAgICBpZiAocHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyKSB7XG4gICAgICBjb25maWcubW9kUmVzdWx0cy5FeHBvQWxhcm1BcHBHcm91cCA9IHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcjtcbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICAvLyBBZGQgQXBwIEdyb3VwcyBlbnRpdGxlbWVudCBpZiBzcGVjaWZpZWRcbiAgaWYgKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllcikge1xuICAgIGNvbmZpZyA9IHdpdGhFbnRpdGxlbWVudHNQbGlzdChjb25maWcsIChjb25maWcpID0+IHtcbiAgICAgIGNvbnN0IGV4aXN0aW5nR3JvdXBzID0gY29uZmlnLm1vZFJlc3VsdHNbJ2NvbS5hcHBsZS5zZWN1cml0eS5hcHBsaWNhdGlvbi1ncm91cHMnXTtcblxuICAgICAgLy8gRW5zdXJlIGdyb3VwcyBpcyBhbiBhcnJheVxuICAgICAgY29uc3QgZ3JvdXBzOiBzdHJpbmdbXSA9IEFycmF5LmlzQXJyYXkoZXhpc3RpbmdHcm91cHMpID8gKGV4aXN0aW5nR3JvdXBzIGFzIHN0cmluZ1tdKSA6IFtdO1xuXG4gICAgICBpZiAoIWdyb3Vwcy5pbmNsdWRlcyhwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhKSkge1xuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddID0gW1xuICAgICAgICAgIC4uLmdyb3VwcyxcbiAgICAgICAgICBwcm9wcy5pb3NBcHBHcm91cElkZW50aWZpZXIhLFxuICAgICAgICBdO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gY29uZmlnO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBYY29kZSBwcm9qZWN0IGFuZCBzZXQgbWluaW11bSBpT1MgdmVyc2lvblxuICBjb25maWcgPSB3aXRoWGNvZGVQcm9qZWN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbnN0IHhjb2RlUHJvamVjdCA9IGNvbmZpZy5tb2RSZXN1bHRzO1xuICAgIGNvbnN0IHByb2plY3RSb290ID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdFJvb3Q7XG5cbiAgICAvLyBVcGRhdGUgYnVpbGQgc2V0dGluZ3MgZm9yIGFsbCBjb25maWd1cmF0aW9uc1xuICAgIGNvbnN0IGJ1aWxkQ29uZmlndXJhdGlvbnMgPSB4Y29kZVByb2plY3QucGJ4WENCdWlsZENvbmZpZ3VyYXRpb25TZWN0aW9uPy4oKTtcbiAgICBpZiAoYnVpbGRDb25maWd1cmF0aW9ucykge1xuICAgICAgT2JqZWN0LnZhbHVlcyhidWlsZENvbmZpZ3VyYXRpb25zKS5mb3JFYWNoKChjb25maWc6IGFueSkgPT4ge1xuICAgICAgICBpZiAoY29uZmlnLmJ1aWxkU2V0dGluZ3MpIHtcbiAgICAgICAgICBjb25maWcuYnVpbGRTZXR0aW5ncy5JUEhPTkVPU19ERVBMT1lNRU5UX1RBUkdFVCA9ICcyNi4xJztcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBpT1MgcHJvamVjdCBpZiBzcGVjaWZpZWRcbiAgICBpZiAocHJvcHMuc291bmRzICYmIHByb3BzLnNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXROYW1lID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICAgIGNvbnN0IHBsYXRmb3JtUHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290O1xuXG4gICAgICBmb3IgKGNvbnN0IHNvdW5kUGF0aCBvZiBwcm9wcy5zb3VuZHMpIHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdW5kUGF0aCk7XG5cbiAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBwYXRoLmJhc2VuYW1lKGFic29sdXRlU291bmRQYXRoKTtcbiAgICAgICAgICBjb25zdCBkZXN0UGF0aCA9IHBhdGguam9pbihwbGF0Zm9ybVByb2plY3RSb290LCB0YXJnZXROYW1lLCBmaWxlTmFtZSk7XG5cbiAgICAgICAgICAvLyBDb3B5IGZpbGUgdG8gaU9TIHByb2plY3QgZGlyZWN0b3J5XG4gICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG5cbiAgICAgICAgICAvLyBBZGQgdG8gWGNvZGUgcHJvamVjdCdzIFJlc291cmNlcyBncm91cCB1c2luZyBFeHBvJ3MgdXRpbGl0eVxuICAgICAgICAgIElPU0NvbmZpZy5YY29kZVV0aWxzLmFkZFJlc291cmNlRmlsZVRvR3JvdXAoe1xuICAgICAgICAgICAgZmlsZXBhdGg6IGRlc3RQYXRoLFxuICAgICAgICAgICAgZ3JvdXBOYW1lOiB0YXJnZXROYW1lLFxuICAgICAgICAgICAgaXNCdWlsZEZpbGU6IHRydWUsXG4gICAgICAgICAgICBwcm9qZWN0OiB4Y29kZVByb2plY3QsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==