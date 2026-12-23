import { create } from 'zustand';
import type { AlarmSession } from 'expo-alarm';
import type { ActiveAlarmState } from '../types';

const CHALLENGE_TIMEOUT_MS = 60 * 1000; // 60 seconds

interface ActiveAlarmStore {
  activeAlarm: ActiveAlarmState | null;

  /** iOS: copy what the native engine says the alarm is doing. */
  follow: (session: AlarmSession | null) => void;

  // Actions
  startAlarm: (alarmId: string) => void;
  snooze: () => void;
  startChallenge: () => void;
  dismiss: () => void;
  setMuted: (muted: boolean) => void;

  // Challenge mode actions
  startChallengeMode: () => void;
  extendChallengeDeadline: () => void;
  challengeTimeout: () => void;
  /** Android: on to the next challenge */
  finishChallenge: () => void;
  completeChallenge: () => void;
}

export const useActiveAlarmStore = create<ActiveAlarmStore>((set, get) => ({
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
        isMuted: false,
        challengeStartedAt: null,
        inChallengeMode: session.phase === 'challenge',
        challengeDeadline: isWaiting ? null : deadline,
        wakeCheckAt: isWaiting ? deadline : null,
        challengesDone: session.challengesDone,
        challengeAttempts: 0,
      },
    });
  },

  startAlarm: (alarmId) => {
    const current = get().activeAlarm;

    // If we're re-ringing after a challenge timeout, preserve challenge mode state
    if (current?.alarmId === alarmId && current.inChallengeMode) {
      set({
        activeAlarm: {
          ...current,
          challengeAttempts: current.challengeAttempts + 1,
          challengeDeadline: null, // Clear deadline until user taps Stop again
        },
      });
      return;
    }

    // Fresh alarm start
    set({
      activeAlarm: {
        alarmId,
        snoozeCount: 0,
        isMuted: false,
        challengeStartedAt: null,
        inChallengeMode: false,
        challengeDeadline: null,
        challengesDone: 0,
        challengeAttempts: 0,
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

  // Challenge mode: Enter when user taps Stop with a challenge configured
  startChallengeMode: () => {
    const current = get().activeAlarm;
    if (!current) return;

    const deadline = new Date(Date.now() + CHALLENGE_TIMEOUT_MS).toISOString();

    set({
      activeAlarm: {
        ...current,
        inChallengeMode: true,
        challengeDeadline: deadline,
        challengeStartedAt: new Date().toISOString(),
      },
    });
  },

  // Extend the challenge deadline (called when user interacts with challenge)
  extendChallengeDeadline: () => {
    const current = get().activeAlarm;
    if (!current || !current.inChallengeMode) return;

    const deadline = new Date(Date.now() + CHALLENGE_TIMEOUT_MS).toISOString();

    set({
      activeAlarm: {
        ...current,
        challengeDeadline: deadline,
      },
    });
  },

  // Called when challenge times out (alarm will re-ring)
  challengeTimeout: () => {
    const current = get().activeAlarm;
    if (!current) return;

    set({
      activeAlarm: {
        ...current,
        challengeDeadline: null,
        // inChallengeMode stays true - user can't snooze after starting a challenge
        // challengeAttempts will be incremented when startAlarm is called on re-ring
      },
    });
  },

  finishChallenge: () => {
    const current = get().activeAlarm;
    if (!current) return;

    set({ activeAlarm: { ...current, challengesDone: current.challengesDone + 1 } });
    get().extendChallengeDeadline();
  },

  // Called when the last challenge is finished
  completeChallenge: () => {
    set({ activeAlarm: null });
  },
}));
