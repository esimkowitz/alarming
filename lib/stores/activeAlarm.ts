import type { AlarmSession } from 'expo-alarm';
import { create } from 'zustand';

import type { ActiveAlarmState } from '../types';

interface ActiveAlarmStore {
  activeAlarm: ActiveAlarmState | null;

  /** Copy what the native engine says the alarm is doing. */
  follow: (session: AlarmSession | null) => void;
}

export const useActiveAlarmStore = create<ActiveAlarmStore>((set) => ({
  activeAlarm: null,

  follow: (session) => {
    const deadline = session?.deadline ? new Date(session.deadline).toISOString() : null;
    const isWaiting = session?.phase === 'waiting';
    set({
      activeAlarm: session && {
        alarmId: session.alarmId,
        snoozesLeft: session.snoozesLeft,
        soundIsQuiet: session.soundIsQuiet,
        inChallengeMode: session.phase === 'challenge',
        challengeDeadline: isWaiting ? null : deadline,
        wakeCheckAt: isWaiting ? deadline : null,
        challengesDone: session.challengesDone,
      },
    });
  },
}));
