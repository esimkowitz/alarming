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
import { existingSounds } from './sounds';
import { targetName, withAlarmShortcuts } from './withAlarmShortcuts';
import { ExpoAlarmPluginProps } from './withExpoAlarm';

const DEPLOYMENT_TARGET = '26.1';

export const withAlarmIOS: ConfigPlugin<ExpoAlarmPluginProps> = (config, props) => {
  // CocoaPods reads its own copy of the minimum version
  config = withPodfileProperties(config, (config) => {
    config.modResults['ios.deploymentTarget'] = DEPLOYMENT_TARGET;
    return config;
  });

  config = withInfoPlist(config, (config) => {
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

  config = withEntitlementsPlist(config, (config) => {
    const group = props.iosAppGroupIdentifier;
    if (group) {
      const existingGroups = config.modResults['com.apple.security.application-groups'];

      const groups: string[] = Array.isArray(existingGroups) ? (existingGroups as string[]) : [];

      if (!groups.includes(group)) {
        config.modResults['com.apple.security.application-groups'] = [...groups, group];
      }
    }

    // Lets the notification beside a ring through a Focus
    config.modResults['com.apple.developer.usernotifications.time-sensitive'] = true;

    return config;
  });

  config = withXcodeProject(config, (config) => {
    const xcodeProject = config.modResults;
    const projectRoot = config.modRequest.projectRoot;

    const buildConfigurations = xcodeProject.pbxXCBuildConfigurationSection?.();
    if (buildConfigurations) {
      Object.values(buildConfigurations).forEach((config: any) => {
        if (config.buildSettings) {
          config.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = DEPLOYMENT_TARGET;
        }
      });
    }

    const sounds = existingSounds(props, projectRoot);
    if (sounds.length > 0) {
      const target = targetName(config.modRequest.projectName);
      const platformProjectRoot = config.modRequest.platformProjectRoot;

      for (const { source, name } of sounds) {
        const destPath = path.join(platformProjectRoot, target, name);

        fs.copyFileSync(source, destPath);
        IOSConfig.XcodeUtils.addResourceFileToGroup({
          filepath: destPath,
          groupName: target,
          isBuildFile: true,
          project: xcodeProject,
        });
      }
    }

    return config;
  });

  return withAlarmShortcuts(config);
};
