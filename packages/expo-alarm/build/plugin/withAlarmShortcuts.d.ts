import { ConfigPlugin } from 'expo/config-plugins';
/** The app's own folder and group in the Xcode project. */
export declare const targetName: (projectName?: string) => string;
export declare function addShortcutsHook(delegate: string): string;
/** Puts the list of Siri phrases into the app itself, which is the only place iOS reads it from. */
export declare const withAlarmShortcuts: ConfigPlugin;
