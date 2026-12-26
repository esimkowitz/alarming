import { addShortcutsHook } from './withAlarmShortcuts';

const DELEGATE = `internal import Expo
import React

class AppDelegate: ExpoAppDelegate {
  func application() -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`;

test('the app tells the engine how to refresh the shortcuts before it finishes starting', () => {
  const result = addShortcutsHook(DELEGATE);

  expect(result).toContain('internal import ExpoAlarm\n');
  expect(result).toContain(
    '    AlarmShortcutsHook.register { AlarmShortcuts.updateAppShortcutParameters() }\n    return super.application('
  );
});

test('adding it again changes nothing', () => {
  const once = addShortcutsHook(DELEGATE);

  expect(addShortcutsHook(once)).toBe(once);
});

test('a start call that is not on its own line stops the prebuild', () => {
  const delegate = DELEGATE.replace('    return super', '    if ready { return super');

  expect(() => addShortcutsHook(delegate)).toThrow('AppDelegate');
});

test('an app delegate it does not know stops the prebuild', () => {
  expect(() => addShortcutsHook('import Expo\n')).toThrow('AppDelegate');
});
