import { create } from 'zustand';
import type { AlarmSession } from 'expo-alarm';
import type { ActiveAlarmState } from '../types';

const CHALLENGE_TIMEOUT_MS = 60 * 1000;

const newDeadline = () => new Date(Date.now() + CHALLENGE_TIMEOUT_MS).toISOString();

interface ActiveAlarmStore {
  activeAlarm: ActiveAlarmState | null;

  /** iOS: copy what the native engine says the alarm is doing. */
  follow: (session: AlarmSession | null) => void;

  // Android, where JavaScript keeps track itself
  startAlarm: (alarmId: string) => void;
  snooze: () => void;
  dismiss: () => void;
  /** Stop was pressed on an alarm with challenges */
  startChallengeMode: () => void;
  extendChallengeDeadline: () => void;
  /** On to the next challenge */
  finishChallenge: () => void;
}

export const useActiveAlarmStore = create<ActiveAlarmStore>((set, get) => {
  const change = (changes: (current: ActiveAlarmState) => Partial<ActiveAlarmState>) =>
    set(({ activeAlarm }) => ({
      activeAlarm: activeAlarm && { ...activeAlarm, ...changes(activeAlarm) },
    }));

  return {
    activeAlarm: null,

    follow: (session) => {
      const deadline = session?.deadline ? new Date(session.deadline).toISOString() : null;
      const isWaiting = session?.phase === 'waiting';
      set({
        activeAlarm: session && {
          alarmId: session.alarmId,
          snoozesLeft: session.snoozesLeft,
          soundIsQuiet: session.soundIsQuiet,
          snoozeCount: 0,
          inChallengeMode: session.phase === 'challenge',
          challengeDeadline: isWaiting ? null : deadline,
          wakeCheckAt: isWaiting ? deadline : null,
          challengesDone: session.challengesDone,
        },
      });
    },

    startAlarm: (alarmId) => {
      const current = get().activeAlarm;

      // Rings again because its challenge took too long. What is done stays done.
      if (current?.alarmId === alarmId && current.inChallengeMode) {
        change(() => ({ challengeDeadline: null }));
        return;
      }

      set({
        activeAlarm: {
          alarmId,
          snoozeCount: 0,
          inChallengeMode: false,
          challengeDeadline: null,
          challengesDone: 0,
        },
      });
    },

    snooze: () => change(({ snoozeCount }) => ({ snoozeCount: snoozeCount + 1 })),

    dismiss: () => set({ activeAlarm: null }),

    startChallengeMode: () =>
      change(() => ({ inChallengeMode: true, challengeDeadline: newDeadline() })),

    extendChallengeDeadline: () =>
      change(({ inChallengeMode }) =>
        inChallengeMode ? { challengeDeadline: newDeadline() } : {}
      ),

    finishChallenge: () => {
      change(({ challengesDone }) => ({ challengesDone: challengesDone + 1 }));
      get().extendChallengeDeadline();
    },
  };
});
