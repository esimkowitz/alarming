import { ConfigPlugin, IOSConfig, withAppDelegate, withXcodeProject } from 'expo/config-plugins';
import * as fs from 'fs';
import * as path from 'path';

const SOURCE = path.resolve(__dirname, '../../ios/AppTarget/AlarmShortcuts.swift');
const HOOK = 'AlarmShortcutsHook.register { AlarmShortcuts.updateAppShortcutParameters() }';
/** The line that ends the app's start, with its indentation */
const START =
  /^([ \t]*)return super\.application\(application, didFinishLaunchingWithOptions: launchOptions\)/m;

/** The app's own folder and group in the Xcode project. */
export const targetName = (projectName?: string) => projectName || 'Alarming';

export function addShortcutsHook(delegate: string): string {
  if (delegate.includes(HOOK)) return delegate;
  if (!START.test(delegate)) {
    throw new Error('expo-alarm: AppDelegate has changed, so the Siri shortcuts cannot be added');
  }
  return `internal import ExpoAlarm\n${delegate}`.replace(START, `$1${HOOK}\n$&`);
}

/** Puts the list of Siri phrases into the app itself, which is the only place iOS reads it from. */
export const withAlarmShortcuts: ConfigPlugin = (config) => {
  config = withAppDelegate(config, (config) => {
    config.modResults.contents = addShortcutsHook(config.modResults.contents);
    return config;
  });

  return withXcodeProject(config, (config) => {
    const target = targetName(config.modRequest.projectName);
    const filepath = `${target}/${path.basename(SOURCE)}`;
    fs.copyFileSync(SOURCE, path.join(config.modRequest.platformProjectRoot, filepath));
    if (!config.modResults.hasFile(filepath)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
        filepath,
        groupName: target,
        project: config.modResults,
      });
    }
    return config;
  });
};
