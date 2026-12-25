import { ConfigPlugin, IOSConfig, withAppDelegate, withXcodeProject } from 'expo/config-plugins';
import * as fs from 'fs';
import * as path from 'path';

const SOURCE = path.resolve(__dirname, '../../ios/AppTarget/AlarmShortcuts.swift');
const HOOK = 'AlarmShortcutsHook.register { AlarmShortcuts.updateAppShortcutParameters() }';
const START = 'return super.application(application, didFinishLaunchingWithOptions: launchOptions)';

export function addShortcutsHook(delegate: string): string {
  if (delegate.includes(HOOK)) return delegate;
  if (!delegate.includes(START)) {
    throw new Error('expo-alarm: AppDelegate has changed, so the Siri shortcuts cannot be added');
  }
  return `internal import ExpoAlarm\n${delegate}`.replace(
    new RegExp(`^([ \\t]*)${START.replace(/[().]/g, '\\$&')}`, 'm'),
    `$1${HOOK}\n$1${START}`
  );
}

/** Puts the list of Siri phrases into the app itself, which is the only place iOS reads it from. */
export const withAlarmShortcuts: ConfigPlugin = (config) => {
  config = withAppDelegate(config, (config) => {
    config.modResults.contents = addShortcutsHook(config.modResults.contents);
    return config;
  });

  return withXcodeProject(config, (config) => {
    const target = config.modRequest.projectName || 'Alarming';
    const file = path.join(config.modRequest.platformProjectRoot, target, path.basename(SOURCE));
    fs.copyFileSync(SOURCE, file);
    if (!config.modResults.hasFile(`${target}/${path.basename(SOURCE)}`)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
        filepath: `${target}/${path.basename(SOURCE)}`,
        groupName: target,
        project: config.modResults,
      });
    }
    return config;
  });
};
