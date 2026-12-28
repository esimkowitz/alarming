import * as ExpoAlarm from 'expo-alarm';

import { initializeDatabase } from '../db';
import { useAlarmsStore } from '../stores/alarms';
import { refreshAlarms } from './refresh';

const ringing = {
  alarmId: 'a',
  phase: 'ringing' as const,
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
  soundInChallenge: false,
  asksForChallenge: false,
};
const lastNight = { ...ringing, phase: 'challenge' as const, deadline: Date.now() - 9 * 3_600_000 };

const getSession = jest.mocked(ExpoAlarm.getSession);
const sync = jest.mocked(ExpoAlarm.syncAlarms);

/** What was shown, and when the alarms were synced, in order */
async function stepsOf(refresh: typeof refreshAlarms): Promise<unknown[]> {
  const steps: unknown[] = [];
  sync.mockImplementationOnce(async () => {
    steps.push('sync');
    return [];
  });
  await refresh((session) => steps.push(session));
  return steps;
}

beforeAll(() => initializeDatabase());
beforeEach(() => getSession.mockReset().mockResolvedValue(null));

describe('refreshAlarms', () => {
  it('shows a ringing alarm before it syncs, which can take a while', async () => {
    getSession.mockResolvedValue(ringing);
    expect(await stepsOf(refreshAlarms)).toEqual([ringing, 'sync', ringing]);
  });

  it('knows an alarm made outside the app before it shows it', async () => {
    getSession.mockResolvedValue(ringing);
    jest.mocked(ExpoAlarm.getOutsideChanges).mockResolvedValueOnce([
      {
        id: 'a',
        kind: 'created',
        revision: 1,
        hour: 7,
        minute: 0,
        repeatDays: [],
        name: 'Work',
        maxSnoozes: 3,
        enabled: true,
      },
    ]);
    let known: string | undefined;
    await refreshAlarms(() => {
      known ??= useAlarmsStore.getState().alarms.find(({ id }) => id === 'a')?.label ?? 'nothing';
    });
    expect(known).toBe('Work');
  });

  it('waits for the sync with what may be over', async () => {
    getSession.mockResolvedValueOnce(lastNight).mockResolvedValue(null);
    expect(await stepsOf(refreshAlarms)).toEqual(['sync', null]);
  });
});
