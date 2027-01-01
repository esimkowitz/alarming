import { describeDay, describeDays, describeWait, nextAlarm, nextRing } from './nextAlarm';
import { MINUTE_MS } from './time';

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
  expect(describeWait(minutes * MINUTE_MS)).toBe(text);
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

describe('a snoozed alarm', () => {
  const named = (id: string, ...rest: Parameters<typeof alarm>) => ({ id, ...alarm(...rest) });
  const until = (minutes: number) => NOW.getTime() + minutes * MINUTE_MS;

  test('is next when it rings again before any schedule', () => {
    const [work, other] = [named('work', 21, 35), named('other', 22, 0)];

    const next = nextAlarm([work, other], NOW, [{ alarmId: 'work', until: until(9) }]);

    expect(next).toEqual({ alarm: work, at: new Date(until(9)) });
  });

  test('is not next when another alarm rings sooner', () => {
    const [work, other] = [named('work', 21, 35), named('other', 21, 45)];

    const next = nextAlarm([work, other], NOW, [{ alarmId: 'work', until: until(9) }]);

    expect(next?.alarm).toBe(other);
  });

  test('counts by its schedule again once the snooze is over', () => {
    const next = nextAlarm([named('work', 21, 35)], NOW, [{ alarmId: 'work', until: until(0) }]);

    expect(next?.at).toEqual(new Date(2026, 11, 23, 21, 35));
  });
});

test.each([
  [22, 'today'],
  [23, 'tomorrow'],
  [24, 'Thursday'],
  [28, 'Monday'],
  // Also a Tuesday
  [29, 'next Tuesday'],
])('December %i is %s', (day, name) => {
  expect(describeDay(new Date(2026, 11, day, 23, 0), NOW)).toBe(name);
});
