import { create } from 'zustand';
import type { ActiveAlarmState } from '../types';

interface ActiveAlarmStore {
  activeAlarm: ActiveAlarmState | null;

  // Actions
  startAlarm: (alarmId: string) => void;
  snooze: () => void;
  startChallenge: () => void;
  dismiss: () => void;
  setMuted: (muted: boolean) => void;
}

export const useActiveAlarmStore = create<ActiveAlarmStore>((set, get) => ({
  activeAlarm: null,

  startAlarm: (alarmId) => {
    set({
      activeAlarm: {
        alarmId,
        snoozeCount: 0,
        isMuted: false,
        challengeStartedAt: null,
      },
    });
  },

  snooze: () => {
    const current = get().activeAlarm;
    if (!current) return;

    set({
      activeAlarm: {
        ...current,
        snoozeCount: current.snoozeCount + 1,
        challengeStartedAt: null,
      },
    });
  },

  startChallenge: () => {
    const current = get().activeAlarm;
    if (!current) return;

    set({
      activeAlarm: {
        ...current,
        challengeStartedAt: new Date().toISOString(),
      },
    });
  },

  dismiss: () => {
    set({ activeAlarm: null });
  },

  setMuted: (muted) => {
    const current = get().activeAlarm;
    if (!current) return;

    set({
      activeAlarm: {
        ...current,
        isMuted: muted,
      },
    });
  },
}));
