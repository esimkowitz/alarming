import { alarmDefaults, DEFAULT_SETTINGS, toSettings } from './types';

test('what is chosen in Settings is what a new alarm starts with', () => {
  const chosen = {
    soundId: 'marimba',
    volume: 0.5,
    fadeInSeconds: 30,
    snoozeDurationMinutes: 5,
    maxSnoozes: 0,
    wakeCheckMinutes: 10,
    muteWhileSolving: true,
  };
  expect(alarmDefaults({ ...DEFAULT_SETTINGS, ...toSettings(chosen) })).toEqual(chosen);
});

test('until it is chosen, a new alarm keeps its sound while solving', () => {
  expect(alarmDefaults(DEFAULT_SETTINGS).muteWhileSolving).toBe(false);
});
