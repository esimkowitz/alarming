import { count, formatRepeatDays, formatTime, splitTime } from './time';

// Newer ICU versions put a narrow no-break space before AM/PM
const normalizeSpaces = (text: string) => text.replace(/\u202f/g, ' ');

describe('formatTime', () => {
  test.each([
    [0, 0, '12:00 AM'],
    [7, 5, '7:05 AM'],
    [12, 0, '12:00 PM'],
    [23, 59, '11:59 PM'],
  ])('formats %i:%i as %s', (hour, minute, expected) => {
    expect(normalizeSpaces(formatTime(hour, minute))).toBe(expected);
  });
});

test('splits a time from its AM or PM', () => {
  expect(splitTime(7, 5)).toEqual({ time: '7:05', period: 'AM' });
});

describe('formatRepeatDays', () => {
  test.each([
    [[0, 1, 2, 3, 4, 5, 6], 'Every day'],
    [[1, 2, 3, 4, 5], 'Weekdays'],
    [[6, 0], 'Weekends'],
    [[4, 2], 'Tue, Thu'],
  ])('names the days %j as %s', (days, expected) => {
    expect(formatRepeatDays(days, 7, 0)).toBe(expected);
  });

  describe('for a one-time alarm', () => {
    beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 22, 8, 0) }));
    afterEach(() => jest.useRealTimers());

    test('says Today when the time is still ahead', () => {
      expect(formatRepeatDays([], 8, 1)).toBe('Today');
    });

    test('says Tomorrow when the time has passed', () => {
      expect(formatRepeatDays([], 7, 59)).toBe('Tomorrow');
    });
  });
});

describe('count', () => {
  test.each([
    [0, '0 minutes'],
    [1, '1 minute'],
    [3, '3 minutes'],
  ])('%i is "%s"', (number, expected) => {
    expect(count(number, 'minute')).toBe(expected);
  });
});
