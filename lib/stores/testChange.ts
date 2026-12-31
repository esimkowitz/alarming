import type { OutsideChange } from 'expo-alarm';

/** For tests: what was done outside the app to an alarm at 7. */
export const outsideChange = (
  id: string,
  kind: 'created' | 'switched',
  { name, enabled }: { name: string; enabled: boolean }
): OutsideChange => ({
  id,
  kind,
  revision: 1,
  name,
  enabled,
  hour: 7,
  minute: 0,
  repeatDays: [],
  maxSnoozes: 3,
});
