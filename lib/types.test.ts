import { alarmDefaults, DEFAULT_SETTINGS, toSettings } from './types';

test('what is chosen in Settings is what a new alarm starts with', () => {
  const chosen = {
    soundId: 'marimba',
    volume: 0.5,
    fadeInSeconds: 30,
    snoozeDurationMinutes: 5,
    maxSnoozes: 0,
    wakeCheckMinutes: 10,
  };
  expect(alarmDefaults({ ...DEFAULT_SETTINGS, ...toSettings(chosen) })).toEqual(chosen);
});
