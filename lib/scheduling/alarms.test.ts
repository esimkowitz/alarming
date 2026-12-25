import {
  isAlarmVolumeVeryLow,
  raiseAlarmVolume,
  requestAuthorization,
  startTestAlarm,
  syncAlarms as syncNative,
} from 'expo-alarm';
import { Alert } from 'react-native';

import type { Alarm } from '../types';
import { applyAlarm, syncAlarms, testAlarm } from './alarms';

const on: Alarm = {
  id: 'on',
  label: 'Alarm',
  hour: 7,
  minute: 0,
  enabled: true,
  repeatDays: [],
  soundId: 'bell',
  volume: 1,
  fadeInSeconds: 0,
  snoozeDurationMinutes: 5,
  maxSnoozes: 3,
  challenges: [],
  wakeCheckMinutes: 0,
  muteWhileSolving: false,
  createdAt: '',
  updatedAt: '',
};
const off: Alarm = { ...on, id: 'off', enabled: false };

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(requestAuthorization).mockResolvedValue('authorized');
});

test('only alarms that are on are passed to the system', async () => {
  jest.mocked(syncNative).mockResolvedValueOnce(['done']);

  expect(await syncAlarms([on, off])).toEqual(['done']);
  expect(syncNative).toHaveBeenCalledWith([expect.objectContaining({ id: on.id })]);
  expect(alert).not.toHaveBeenCalled();
});

test('the user is warned when alarms that are on cannot ring', async () => {
  jest.mocked(requestAuthorization).mockResolvedValue('denied');

  expect(await syncAlarms([on])).toEqual([]);
  expect(syncNative).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith(
    'Your alarms won’t ring',
    expect.stringMatching(/^Allow alarms in Settings > Apps > Alarming.* to turn them back on\.$/),
    expect.any(Array)
  );
});

test('there is no warning about permission when every alarm is off', async () => {
  jest.mocked(requestAuthorization).mockResolvedValue('denied');

  await syncAlarms([off]);
  expect(alert).not.toHaveBeenCalled();
});

test('the user is warned when alarms could not be set again', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(syncNative).mockRejectedValueOnce(new Error('failed'));

  expect(await syncAlarms([on])).toEqual([]);
  expect(alert).toHaveBeenCalledWith(
    'Your alarms may not ring',
    expect.any(String),
    expect.any(Array)
  );
});

test('a very low alarm volume is pointed out when an alarm is set, and can be raised', async () => {
  jest.mocked(isAlarmVolumeVeryLow).mockResolvedValue(true);

  expect(await applyAlarm(off)).toBe(true);
  expect(alert).not.toHaveBeenCalled();

  expect(await applyAlarm(on)).toBe(true);
  await Promise.resolve();
  expect(alert).toHaveBeenCalledWith(
    'Your alarm volume is very low',
    expect.any(String),
    expect.any(Array)
  );
  alert.mock.calls[0][2]?.find(({ text }) => text === 'Turn it up')?.onPress?.();
  expect(raiseAlarmVolume).toHaveBeenCalled();
});

test('a test rings with the chosen sound and volume', async () => {
  await testAlarm('bell', 0.5);
  expect(startTestAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ soundId: 'bell', volume: 0.5 })
  );
  expect(alert).not.toHaveBeenCalled();
});

test('a test asks for permission when alarms are not allowed', async () => {
  jest.mocked(requestAuthorization).mockResolvedValue('denied');

  await testAlarm('bell', 1);
  expect(startTestAlarm).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith(
    'The test can’t ring',
    expect.stringContaining('Allow alarms in'),
    expect.any(Array)
  );
});

test('the user is told when a test could not be set', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(startTestAlarm).mockRejectedValueOnce(new Error('failed'));

  await testAlarm('bell', 1);
  expect(alert).toHaveBeenCalledWith('The test can’t ring', expect.any(String), expect.any(Array));
});
