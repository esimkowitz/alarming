import type { AlarmSession } from 'expo-alarm';

/** For tests: what the engine says of an alarm with nothing done yet. */
export const session = (
  phase: AlarmSession['phase'],
  more: Partial<AlarmSession> = {}
): AlarmSession => ({
  alarmId: 'a',
  phase,
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
  soundInChallenge: false,
  asksForChallenge: false,
  ...more,
});
