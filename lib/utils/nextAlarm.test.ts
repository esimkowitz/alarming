import { describeDays, describeWait, nextAlarm, nextRing } from './nextAlarm';

/** Tuesday 22 December 2026, 21:40 */
const NOW = new Date(2026, 11, 22, 21, 40);
const alarm = (hour: number, minute: number, repeatDays: number[] = [], enabled = true) => ({
  hour,
  minute,
  repeatDays,
  enabled,
});

test('a one-time alarm rings today if there is still time, or else tomorrow', () => {
  expect(nextRing(alarm(22, 0), NOW)).toEqual(new Date(2026, 11, 22, 22, 0));
  expect(nextRing(alarm(7, 0), NOW)).toEqual(new Date(2026, 11, 23, 7, 0));
});

test('a repeating alarm waits for its next day', () => {
  expect(nextRing(alarm(7, 0, [5]), NOW)).toEqual(new Date(2026, 11, 25, 7, 0));
  // Tuesday's has gone, so a week from today
  expect(nextRing(alarm(7, 0, [2]), NOW)).toEqual(new Date(2026, 11, 29, 7, 0));
});

test('the next alarm is the first to ring, ignoring those that are off', () => {
  const [off, late, soon] = [alarm(22, 0, [], false), alarm(9, 0), alarm(7, 0, [3])];

  expect(nextAlarm([off, late, soon], NOW)?.alarm).toBe(soon);
  expect(nextAlarm([off], NOW)).toBeNull();
});

test.each([
  [0.5, 'less than a minute'],
  [1, '1 min'],
  [45, '45 min'],
  [60, '1 hour'],
  [61, '1 hour 1 min'],
  [14 * 60 + 20, '14 hours 20 min'],
  [24 * 60, '1 day'],
  [2 * 24 * 60 + 3 * 60 + 5, '2 days 3 hours'],
])('a wait of %s minutes is "%s"', (minutes, text) => {
  expect(describeWait(minutes * 60_000)).toBe(text);
});

test.each([
  [[1, 2, 3, 4, 5], 'weekdays'],
  [[0, 6], 'weekends'],
  [[0, 1, 2, 3, 4, 5, 6], 'every day'],
  [[2], 'Tuesdays'],
  [[2, 4], 'Tue and Thu'],
  [[0, 1, 3], 'Mon, Wed and Sun'],
])('days %j read as "%s"', (days, text) => {
  expect(describeDays(alarm(7, 0, days), NOW)).toBe(text);
});

test('a one-time alarm says when, and one that is off says so', () => {
  expect(describeDays(alarm(22, 0), NOW)).toBe('today');
  expect(describeDays(alarm(7, 0), NOW)).toBe('tomorrow');
  expect(describeDays(alarm(7, 0, [1], false), NOW)).toBe('off');
});
