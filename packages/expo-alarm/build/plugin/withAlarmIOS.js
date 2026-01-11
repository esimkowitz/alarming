'use strict';
let __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        let desc = Object.getOwnPropertyDescriptor(m, k);
        if (!desc || ('get' in desc ? !m.__esModule : desc.writable || desc.configurable)) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
let __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, 'default', { enumerable: true, value: v });
      }
    : function (o, v) {
        o['default'] = v;
      });
let __importStar =
  (this && this.__importStar) ||
  (function () {
    let ownKeys = function (o) {
      ownKeys =
        Object.getOwnPropertyNames ||
        function (o) {
          let ar = [];
          for (let k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
          return ar;
        };
      return ownKeys(o);
    };
    return function (mod) {
      if (mod && mod.__esModule) return mod;
      let result = {};
      if (mod != null)
        for (let k = ownKeys(mod), i = 0; i < k.length; i++)
          if (k[i] !== 'default') __createBinding(result, mod, k[i]);
      __setModuleDefault(result, mod);
      return result;
    };
  })();
Object.defineProperty(exports, '__esModule', { value: true });
exports.withAlarmIOS = void 0;
const config_plugins_1 = require('expo/config-plugins');
const fs = __importStar(require('fs'));
const path = __importStar(require('path'));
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
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2l0aEFsYXJtSU9TLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vcGx1Z2luL3NyYy93aXRoQWxhcm1JT1MudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUEsd0RBTzZCO0FBQzdCLHVDQUF5QjtBQUN6QiwyQ0FBNkI7QUFHdEIsTUFBTSxZQUFZLEdBQXVDLENBQzlELE1BQU0sRUFDTixLQUFLLEVBQ0wsRUFBRTtJQUNGLGdGQUFnRjtJQUNoRixNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtRQUNoRCxNQUFNLENBQUMsVUFBVSxDQUFDLHNCQUFzQixDQUFDLEdBQUcsTUFBTSxDQUFDO1FBQ25ELE9BQU8sTUFBTSxDQUFDO0lBQ2hCLENBQUMsQ0FBQyxDQUFDO0lBRUgsK0NBQStDO0lBQy9DLE1BQU0sR0FBRyxJQUFBLDhCQUFhLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDeEMsTUFBTSxDQUFDLFVBQVUsQ0FBQywwQkFBMEI7WUFDMUMsS0FBSyxDQUFDLHdCQUF3QjtnQkFDOUIsOERBQThELENBQUM7UUFFakUsT0FBTyxNQUFNLENBQUM7SUFDaEIsQ0FBQyxDQUFDLENBQUM7SUFFSCwwQ0FBMEM7SUFDMUMsSUFBSSxLQUFLLENBQUMscUJBQXFCLEVBQUUsQ0FBQztRQUNoQyxNQUFNLEdBQUcsSUFBQSxzQ0FBcUIsRUFBQyxNQUFNLEVBQUUsQ0FBQyxNQUFNLEVBQUUsRUFBRTtZQUNoRCxNQUFNLGNBQWMsR0FDbEIsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxDQUFDO1lBRTdELDRCQUE0QjtZQUM1QixNQUFNLE1BQU0sR0FBYSxLQUFLLENBQUMsT0FBTyxDQUFDLGNBQWMsQ0FBQztnQkFDcEQsQ0FBQyxDQUFFLGNBQTJCO2dCQUM5QixDQUFDLENBQUMsRUFBRSxDQUFDO1lBRVAsSUFBSSxDQUFDLE1BQU0sQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLHFCQUFzQixDQUFDLEVBQUUsQ0FBQztnQkFDbkQsTUFBTSxDQUFDLFVBQVUsQ0FBQyx1Q0FBdUMsQ0FBQyxHQUFHO29CQUMzRCxHQUFHLE1BQU07b0JBQ1QsS0FBSyxDQUFDLHFCQUFzQjtpQkFDN0IsQ0FBQztZQUNKLENBQUM7WUFFRCxPQUFPLE1BQU0sQ0FBQztRQUNoQixDQUFDLENBQUMsQ0FBQztJQUNMLENBQUM7SUFFRCxnRUFBZ0U7SUFDaEUsTUFBTSxHQUFHLElBQUEsaUNBQWdCLEVBQUMsTUFBTSxFQUFFLENBQUMsTUFBTSxFQUFFLEVBQUU7UUFDM0MsTUFBTSxZQUFZLEdBQUcsTUFBTSxDQUFDLFVBQVUsQ0FBQztRQUN2QyxNQUFNLFdBQVcsR0FBRyxNQUFNLENBQUMsVUFBVSxDQUFDLFdBQVcsQ0FBQztRQUVsRCwrQ0FBK0M7UUFDL0MsTUFBTSxtQkFBbUIsR0FDdkIsWUFBWSxDQUFDLDhCQUE4QixFQUFFLEVBQUUsQ0FBQztRQUNsRCxJQUFJLG1CQUFtQixFQUFFLENBQUM7WUFDeEIsTUFBTSxDQUFDLE1BQU0sQ0FBQyxtQkFBbUIsQ0FBQyxDQUFDLE9BQU8sQ0FBQyxDQUFDLE1BQVcsRUFBRSxFQUFFO2dCQUN6RCxJQUFJLE1BQU0sQ0FBQyxhQUFhLEVBQUUsQ0FBQztvQkFDekIsTUFBTSxDQUFDLGFBQWEsQ0FBQywwQkFBMEIsR0FBRyxNQUFNLENBQUM7Z0JBQzNELENBQUM7WUFDSCxDQUFDLENBQUMsQ0FBQztRQUNMLENBQUM7UUFFRCwrQ0FBK0M7UUFDL0MsSUFBSSxLQUFLLENBQUMsTUFBTSxJQUFJLEtBQUssQ0FBQyxNQUFNLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1lBQzVDLE1BQU0sVUFBVSxHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsV0FBVyxJQUFJLFVBQVUsQ0FBQztZQUMvRCxNQUFNLG1CQUFtQixHQUFHLE1BQU0sQ0FBQyxVQUFVLENBQUMsbUJBQW1CLENBQUM7WUFFbEUsS0FBSyxNQUFNLFNBQVMsSUFBSSxLQUFLLENBQUMsTUFBTSxFQUFFLENBQUM7Z0JBQ3JDLE1BQU0saUJBQWlCLEdBQUcsSUFBSSxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsU0FBUyxDQUFDLENBQUM7Z0JBRS9ELElBQUksRUFBRSxDQUFDLFVBQVUsQ0FBQyxpQkFBaUIsQ0FBQyxFQUFFLENBQUM7b0JBQ3JDLE1BQU0sUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLENBQUMsaUJBQWlCLENBQUMsQ0FBQztvQkFDbEQsTUFBTSxRQUFRLEdBQUcsSUFBSSxDQUFDLElBQUksQ0FBQyxtQkFBbUIsRUFBRSxVQUFVLEVBQUUsUUFBUSxDQUFDLENBQUM7b0JBRXRFLHFDQUFxQztvQkFDckMsRUFBRSxDQUFDLFlBQVksQ0FBQyxpQkFBaUIsRUFBRSxRQUFRLENBQUMsQ0FBQztvQkFFN0MsOERBQThEO29CQUM5RCwwQkFBUyxDQUFDLFVBQVUsQ0FBQyxzQkFBc0IsQ0FBQzt3QkFDMUMsUUFBUSxFQUFFLFFBQVE7d0JBQ2xCLFNBQVMsRUFBRSxVQUFVO3dCQUNyQixXQUFXLEVBQUUsSUFBSTt3QkFDakIsT0FBTyxFQUFFLFlBQVk7cUJBQ3RCLENBQUMsQ0FBQztnQkFDTCxDQUFDO1lBQ0gsQ0FBQztRQUNILENBQUM7UUFFRCxPQUFPLE1BQU0sQ0FBQztJQUNoQixDQUFDLENBQUMsQ0FBQztJQUVILE9BQU8sTUFBTSxDQUFDO0FBQ2hCLENBQUMsQ0FBQztBQXZGVyxRQUFBLFlBQVksZ0JBdUZ2QiIsInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7XG4gIENvbmZpZ1BsdWdpbixcbiAgd2l0aEluZm9QbGlzdCxcbiAgd2l0aEVudGl0bGVtZW50c1BsaXN0LFxuICB3aXRoWGNvZGVQcm9qZWN0LFxuICB3aXRoUG9kZmlsZVByb3BlcnRpZXMsXG4gIElPU0NvbmZpZyxcbn0gZnJvbSAnZXhwby9jb25maWctcGx1Z2lucyc7XG5pbXBvcnQgKiBhcyBmcyBmcm9tICdmcyc7XG5pbXBvcnQgKiBhcyBwYXRoIGZyb20gJ3BhdGgnO1xuaW1wb3J0IHsgRXhwb0FsYXJtUGx1Z2luUHJvcHMgfSBmcm9tICcuL3dpdGhFeHBvQWxhcm0nO1xuXG5leHBvcnQgY29uc3Qgd2l0aEFsYXJtSU9TOiBDb25maWdQbHVnaW48RXhwb0FsYXJtUGx1Z2luUHJvcHM+ID0gKFxuICBjb25maWcsXG4gIHByb3BzXG4pID0+IHtcbiAgLy8gU2V0IGlPUyBkZXBsb3ltZW50IHRhcmdldCBpbiBQb2RmaWxlLnByb3BlcnRpZXMuanNvbiAocmVxdWlyZWQgZm9yIENvY29hUG9kcylcbiAgY29uZmlnID0gd2l0aFBvZGZpbGVQcm9wZXJ0aWVzKGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgIGNvbmZpZy5tb2RSZXN1bHRzWydpb3MuZGVwbG95bWVudFRhcmdldCddID0gJzI2LjAnO1xuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIC8vIEFkZCBOU0FsYXJtS2l0VXNhZ2VEZXNjcmlwdGlvbiB0byBJbmZvLnBsaXN0XG4gIGNvbmZpZyA9IHdpdGhJbmZvUGxpc3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uZmlnLm1vZFJlc3VsdHMuTlNBbGFybUtpdFVzYWdlRGVzY3JpcHRpb24gPVxuICAgICAgcHJvcHMuaW9zQWxhcm1Vc2FnZURlc2NyaXB0aW9uID8/XG4gICAgICAnVGhpcyBhcHAgdXNlcyBhbGFybXMgdG8gd2FrZSB5b3UgdXAgYXQgeW91ciBzY2hlZHVsZWQgdGltZXMuJztcblxuICAgIHJldHVybiBjb25maWc7XG4gIH0pO1xuXG4gIC8vIEFkZCBBcHAgR3JvdXBzIGVudGl0bGVtZW50IGlmIHNwZWNpZmllZFxuICBpZiAocHJvcHMuaW9zQXBwR3JvdXBJZGVudGlmaWVyKSB7XG4gICAgY29uZmlnID0gd2l0aEVudGl0bGVtZW50c1BsaXN0KGNvbmZpZywgKGNvbmZpZykgPT4ge1xuICAgICAgY29uc3QgZXhpc3RpbmdHcm91cHMgPVxuICAgICAgICBjb25maWcubW9kUmVzdWx0c1snY29tLmFwcGxlLnNlY3VyaXR5LmFwcGxpY2F0aW9uLWdyb3VwcyddO1xuXG4gICAgICAvLyBFbnN1cmUgZ3JvdXBzIGlzIGFuIGFycmF5XG4gICAgICBjb25zdCBncm91cHM6IHN0cmluZ1tdID0gQXJyYXkuaXNBcnJheShleGlzdGluZ0dyb3VwcylcbiAgICAgICAgPyAoZXhpc3RpbmdHcm91cHMgYXMgc3RyaW5nW10pXG4gICAgICAgIDogW107XG5cbiAgICAgIGlmICghZ3JvdXBzLmluY2x1ZGVzKHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllciEpKSB7XG4gICAgICAgIGNvbmZpZy5tb2RSZXN1bHRzWydjb20uYXBwbGUuc2VjdXJpdHkuYXBwbGljYXRpb24tZ3JvdXBzJ10gPSBbXG4gICAgICAgICAgLi4uZ3JvdXBzLFxuICAgICAgICAgIHByb3BzLmlvc0FwcEdyb3VwSWRlbnRpZmllciEsXG4gICAgICAgIF07XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBjb25maWc7XG4gICAgfSk7XG4gIH1cblxuICAvLyBDb3B5IHNvdW5kIGZpbGVzIHRvIFhjb2RlIHByb2plY3QgYW5kIHNldCBtaW5pbXVtIGlPUyB2ZXJzaW9uXG4gIGNvbmZpZyA9IHdpdGhYY29kZVByb2plY3QoY29uZmlnLCAoY29uZmlnKSA9PiB7XG4gICAgY29uc3QgeGNvZGVQcm9qZWN0ID0gY29uZmlnLm1vZFJlc3VsdHM7XG4gICAgY29uc3QgcHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wcm9qZWN0Um9vdDtcblxuICAgIC8vIFVwZGF0ZSBidWlsZCBzZXR0aW5ncyBmb3IgYWxsIGNvbmZpZ3VyYXRpb25zXG4gICAgY29uc3QgYnVpbGRDb25maWd1cmF0aW9ucyA9XG4gICAgICB4Y29kZVByb2plY3QucGJ4WENCdWlsZENvbmZpZ3VyYXRpb25TZWN0aW9uPy4oKTtcbiAgICBpZiAoYnVpbGRDb25maWd1cmF0aW9ucykge1xuICAgICAgT2JqZWN0LnZhbHVlcyhidWlsZENvbmZpZ3VyYXRpb25zKS5mb3JFYWNoKChjb25maWc6IGFueSkgPT4ge1xuICAgICAgICBpZiAoY29uZmlnLmJ1aWxkU2V0dGluZ3MpIHtcbiAgICAgICAgICBjb25maWcuYnVpbGRTZXR0aW5ncy5JUEhPTkVPU19ERVBMT1lNRU5UX1RBUkdFVCA9ICcyNi4wJztcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29weSBzb3VuZCBmaWxlcyB0byBpT1MgcHJvamVjdCBpZiBzcGVjaWZpZWRcbiAgICBpZiAocHJvcHMuc291bmRzICYmIHByb3BzLnNvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB0YXJnZXROYW1lID0gY29uZmlnLm1vZFJlcXVlc3QucHJvamVjdE5hbWUgfHwgJ0FsYXJtaW5nJztcbiAgICAgIGNvbnN0IHBsYXRmb3JtUHJvamVjdFJvb3QgPSBjb25maWcubW9kUmVxdWVzdC5wbGF0Zm9ybVByb2plY3RSb290O1xuXG4gICAgICBmb3IgKGNvbnN0IHNvdW5kUGF0aCBvZiBwcm9wcy5zb3VuZHMpIHtcbiAgICAgICAgY29uc3QgYWJzb2x1dGVTb3VuZFBhdGggPSBwYXRoLnJlc29sdmUocHJvamVjdFJvb3QsIHNvdW5kUGF0aCk7XG5cbiAgICAgICAgaWYgKGZzLmV4aXN0c1N5bmMoYWJzb2x1dGVTb3VuZFBhdGgpKSB7XG4gICAgICAgICAgY29uc3QgZmlsZU5hbWUgPSBwYXRoLmJhc2VuYW1lKGFic29sdXRlU291bmRQYXRoKTtcbiAgICAgICAgICBjb25zdCBkZXN0UGF0aCA9IHBhdGguam9pbihwbGF0Zm9ybVByb2plY3RSb290LCB0YXJnZXROYW1lLCBmaWxlTmFtZSk7XG5cbiAgICAgICAgICAvLyBDb3B5IGZpbGUgdG8gaU9TIHByb2plY3QgZGlyZWN0b3J5XG4gICAgICAgICAgZnMuY29weUZpbGVTeW5jKGFic29sdXRlU291bmRQYXRoLCBkZXN0UGF0aCk7XG5cbiAgICAgICAgICAvLyBBZGQgdG8gWGNvZGUgcHJvamVjdCdzIFJlc291cmNlcyBncm91cCB1c2luZyBFeHBvJ3MgdXRpbGl0eVxuICAgICAgICAgIElPU0NvbmZpZy5YY29kZVV0aWxzLmFkZFJlc291cmNlRmlsZVRvR3JvdXAoe1xuICAgICAgICAgICAgZmlsZXBhdGg6IGRlc3RQYXRoLFxuICAgICAgICAgICAgZ3JvdXBOYW1lOiB0YXJnZXROYW1lLFxuICAgICAgICAgICAgaXNCdWlsZEZpbGU6IHRydWUsXG4gICAgICAgICAgICBwcm9qZWN0OiB4Y29kZVByb2plY3QsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gY29uZmlnO1xuICB9KTtcblxuICByZXR1cm4gY29uZmlnO1xufTtcbiJdfQ==
