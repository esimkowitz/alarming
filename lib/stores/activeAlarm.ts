import type { AlarmSession } from 'expo-alarm';
import { create } from 'zustand';

interface ActiveAlarmStore {
  /** What the native engine says an alarm is doing now, if anything */
  session: AlarmSession | null;
}

export const useActiveAlarmStore = create<ActiveAlarmStore>(() => ({ session: null }));

/** When the alarm rings again unless the user answers (Unix ms) */
export const answerBy = (session: AlarmSession | null) =>
  session && session.phase !== 'waiting' ? session.deadline : null;

/** When the wake-up check rings, while it is still to come (Unix ms) */
export const checksAt = (session: AlarmSession | null) =>
  session?.phase === 'waiting' ? session.deadline : null;
