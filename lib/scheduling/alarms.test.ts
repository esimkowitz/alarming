import {
  getAuthorizationStatus,
  getScreenAccess,
  isAlarmVolumeVeryLow,
  openScreenSettings,
  raiseAlarmVolume,
  requestAuthorization,
  requestScreenAccess,
  scheduleAlarm,
  setNewAlarmTemplate,
  startTestAlarm,
  syncAlarms as syncNative,
} from 'expo-alarm';
import { Alert, Platform } from 'react-native';

import { alarmDefaults, type Alarm, DEFAULT_SETTINGS, NEW_ALARM } from '../types';
import { applyAlarm, sendNewAlarmTemplate, syncAlarms, testAlarm } from './alarms';

const on: Alarm = {
  id: 'on',
  label: '',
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
  jest.mocked(getAuthorizationStatus).mockResolvedValue('authorized');
  jest.mocked(requestAuthorization).mockResolvedValue('authorized');
});

test('every alarm is passed to the system, so that one that is off can be switched on', async () => {
  jest.mocked(syncNative).mockResolvedValueOnce(['done']);

  expect(await syncAlarms([on, off])).toEqual(['done']);
  expect(syncNative).toHaveBeenCalledWith([
    expect.objectContaining({ id: on.id, enabled: true }),
    expect.objectContaining({ id: off.id, enabled: false }),
  ]);
  expect(alert).not.toHaveBeenCalled();
});

test.each([
  ['its name', { label: 'Gym' }, 'Gym'],
  [
    'its challenges when it has no name',
    {
      challenges: [
        { type: 'math' as const, level: 'easy' as const, targetIds: [] },
        { type: 'qr' as const, level: 'easy' as const, targetIds: [] },
      ],
    },
    'Math, Scan',
  ],
  ['just Alarm with neither', { label: ' ' }, 'Alarm'],
  [
    'Alarm if that is its name',
    {
      label: 'Alarm',
      challenges: [{ type: 'math' as const, level: 'easy' as const, targetIds: [] }],
    },
    'Alarm',
  ],
])('widgets call an alarm by %s', async (_, changes, title) => {
  await syncAlarms([{ ...on, ...changes }]);

  expect(syncNative).toHaveBeenCalledWith([expect.objectContaining({ title })]);
});

test('the system shows Alarm for one without a name', async () => {
  await syncAlarms([on]);

  expect(syncNative).toHaveBeenCalledWith([expect.objectContaining({ label: 'Alarm' })]);
});

describe('permission to set alarms', () => {
  beforeEach(() => {
    jest.mocked(getAuthorizationStatus).mockResolvedValue('notDetermined');
  });

  test.each([
    ['there are no alarms', []],
    ['every alarm is off', [off]],
  ])('is not asked for at the start when %s', async (_, alarms) => {
    expect(await syncAlarms(alarms)).toEqual([]);
    expect(requestAuthorization).not.toHaveBeenCalled();
    expect(syncNative).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  // Such as on a phone restored from a backup
  test('is asked for at the start when an alarm is on', async () => {
    await syncAlarms([off, on]);
    expect(requestAuthorization).toHaveBeenCalledTimes(1);
    expect(syncNative).toHaveBeenCalled();
  });

  /** iOS refuses an alarm until the user has allowed them. */
  const refuseUntil = (answer: Promise<'authorized' | 'denied'>) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(scheduleAlarm).mockRejectedValueOnce(new Error('not allowed'));
    jest.mocked(requestAuthorization).mockImplementation(async () => {
      const status = await answer;
      jest.mocked(getAuthorizationStatus).mockResolvedValue(status);
      return status;
    });
  };

  test('is asked for when the first alarm is set, which is then set', async () => {
    refuseUntil(Promise.resolve('authorized'));

    expect(await applyAlarm(on)).toBe(true);
    expect(requestAuthorization).toHaveBeenCalledTimes(1);
    expect(scheduleAlarm).toHaveBeenCalledTimes(2);
    expect(alert).not.toHaveBeenCalled();
  });

  test('is not asked for when an alarm is switched off', async () => {
    expect(await applyAlarm(off)).toBe(true);
    expect(requestAuthorization).not.toHaveBeenCalled();
  });

  test('is explained after a no, and the alarm is not set', async () => {
    refuseUntil(Promise.resolve('denied'));

    expect(await applyAlarm(on)).toBe(false);
    await new Promise(process.nextTick);
    expect(scheduleAlarm).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls).toEqual([
      ['Alarm not set', expect.stringContaining('Allow alarms in'), expect.any(Array)],
    ]);
  });

  // Closing the system's question makes the app active, which syncs while the alarm is still on
  test('is explained only once when the app syncs during the question', async () => {
    let answer = (_: 'denied') => {};
    refuseUntil(new Promise((resolve) => (answer = resolve)));

    const applied = applyAlarm(on);
    const synced = syncAlarms([on]);
    answer('denied');
    await Promise.all([applied, synced]);
    await new Promise(process.nextTick);

    expect(alert.mock.calls.map(([title]) => title)).toEqual(['Alarm not set']);
  });
});

// Or an alarm that was switched on and quickly off would ring
test('changes to an alarm reach the system in the order they were made', () => {
  void applyAlarm(on);
  void applyAlarm({ ...on, enabled: false });
  expect(jest.mocked(scheduleAlarm).mock.calls.map(([{ enabled }]) => enabled)).toEqual([
    true,
    false,
  ]);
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
  await new Promise(process.nextTick);
  expect(alert).toHaveBeenCalledWith(
    'Your alarm volume is very low',
    expect.any(String),
    expect.any(Array)
  );
  alert.mock.calls[0][2]?.find(({ text }) => text === 'Turn it up')?.onPress?.();
  expect(raiseAlarmVolume).toHaveBeenCalled();
});

describe('showing an alarm on the screen', () => {
  let os: jest.ReplaceProperty<typeof Platform.OS>;
  beforeEach(() => void (os = jest.replaceProperty(Platform, 'OS', 'android')));
  afterEach(() => os.restore());

  const titles = () => alert.mock.calls.map(([title]) => title);
  const set = async () => {
    expect(await applyAlarm(on)).toBe(true);
    await new Promise(process.nextTick);
  };

  test('is asked for when an alarm is set', async () => {
    jest.mocked(getScreenAccess).mockResolvedValueOnce('notDetermined');
    await set();
    expect(requestScreenAccess).toHaveBeenCalledTimes(1);
    expect(titles()).not.toContain('Your alarms can’t be seen');
  });

  test('is not asked for when an alarm is switched off', async () => {
    await applyAlarm(off);
    await new Promise(process.nextTick);
    expect(getScreenAccess).not.toHaveBeenCalled();
  });

  test('is explained after a no, and the alarm is still set', async () => {
    jest.mocked(isAlarmVolumeVeryLow).mockResolvedValue(true);
    jest.mocked(getScreenAccess).mockResolvedValueOnce('notDetermined');
    jest.mocked(requestScreenAccess).mockResolvedValueOnce('denied');
    await set();
    // Not also the volume
    expect(titles()).toEqual(['Your alarms can’t be seen']);
    alert.mock.calls[0][2]?.find(({ text }) => text === 'Open Settings')?.onPress?.();
    expect(openScreenSettings).toHaveBeenCalled();
  });

  test('may be missing only on a locked phone', async () => {
    jest.mocked(getScreenAccess).mockResolvedValueOnce('notificationOnly');
    await set();
    expect(requestScreenAccess).not.toHaveBeenCalled();
    expect(titles()).toEqual(['The screen may stay dark']);
  });
});

// Alarms there do without, and a warning would come up each time one is set
test('an iPhone asks for notifications, and says nothing more after a no', async () => {
  jest.mocked(isAlarmVolumeVeryLow).mockResolvedValue(false);
  jest.mocked(getScreenAccess).mockResolvedValueOnce('notDetermined');
  jest.mocked(requestScreenAccess).mockResolvedValueOnce('denied');

  expect(await applyAlarm(on)).toBe(true);
  await new Promise(process.nextTick);
  expect(requestScreenAccess).toHaveBeenCalledTimes(1);
  expect(alert).not.toHaveBeenCalled();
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

// Or the next sync would set an alarm that Siri made again, which forgets a snooze
test('Siri makes an alarm the same way the app will set it', async () => {
  const settings = { ...DEFAULT_SETTINGS, defaultVolume: 0.6, defaultWakeCheckMinutes: 5 };

  await sendNewAlarmTemplate(settings);
  await applyAlarm({ ...on, ...NEW_ALARM, ...alarmDefaults(settings) });

  const template = jest.mocked(setNewAlarmTemplate).mock.calls[0][0];
  const scheduled = jest.mocked(scheduleAlarm).mock.calls[0][0];
  expect({ ...template, id: scheduled.id }).toEqual(scheduled);
});
