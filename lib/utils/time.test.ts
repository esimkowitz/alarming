import { count, formatTime, splitTime } from './time';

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

describe('count', () => {
  test.each([
    [0, '0 minutes'],
    [1, '1 minute'],
    [3, '3 minutes'],
  ])('%i is "%s"', (number, expected) => {
    expect(count(number, 'minute')).toBe(expected);
  });
});
