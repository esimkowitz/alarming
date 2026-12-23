import {
  ConfigPlugin,
  withInfoPlist,
  withEntitlementsPlist,
  withXcodeProject,
  withPodfileProperties,
  IOSConfig,
} from 'expo/config-plugins';
import * as fs from 'fs';
import * as path from 'path';
import { ExpoAlarmPluginProps } from './withExpoAlarm';

export const withAlarmIOS: ConfigPlugin<ExpoAlarmPluginProps> = (config, props) => {
  // CocoaPods reads its own copy of the minimum version
  config = withPodfileProperties(config, (config) => {
    config.modResults['ios.deploymentTarget'] = '26.1';
    return config;
  });

  config = withInfoPlist(config, (config) => {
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
    config = withEntitlementsPlist(config, (config) => {
      const existingGroups = config.modResults['com.apple.security.application-groups'];

      const groups: string[] = Array.isArray(existingGroups) ? (existingGroups as string[]) : [];

      if (!groups.includes(props.iosAppGroupIdentifier!)) {
        config.modResults['com.apple.security.application-groups'] = [
          ...groups,
          props.iosAppGroupIdentifier!,
        ];
      }

      return config;
    });
  }

  config = withXcodeProject(config, (config) => {
    const xcodeProject = config.modResults;
    const projectRoot = config.modRequest.projectRoot;

    const buildConfigurations = xcodeProject.pbxXCBuildConfigurationSection?.();
    if (buildConfigurations) {
      Object.values(buildConfigurations).forEach((config: any) => {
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
          IOSConfig.XcodeUtils.addResourceFileToGroup({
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
