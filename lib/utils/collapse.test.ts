import {
  clockShare,
  fitted,
  roomToClose,
  shadowShare,
  shortForm,
  squeezeShare,
  swoop,
} from './collapse';

/** From open to closed, in small steps */
const SHARES = Array.from({ length: 101 }, (_, step) => step / 100);

test('the second line starts where it is and ends on the first', () => {
  expect(swoop(0)).toEqual({ across: 0, up: 0 });
  expect(swoop(1)).toEqual({ across: 1, up: 1 });
});

test('it stays put when the page is pulled or scrolled past either end', () => {
  expect(swoop(-0.5)).toEqual(swoop(0));
  expect(swoop(1.5)).toEqual(swoop(1));
});

test('it goes right and up all along, in one curve', () => {
  for (const [index, share] of SHARES.slice(1).entries()) {
    expect(swoop(share).across).toBeGreaterThanOrEqual(swoop(SHARES[index]).across);
    expect(swoop(share).up).toBeGreaterThan(swoop(SHARES[index]).up);
  }
});

test('it is past the first line before it rises into it', () => {
  // Their letters meet once the second line is a quarter of the way up. A first line as short as
  // "1 day" then needs it 91% of the way across.
  for (const share of SHARES) {
    const { across, up } = swoop(share);
    if (up > 0.25) expect(across).toBeGreaterThan(0.93);
  }
});

test('the clock is small before the text has arrived', () => {
  expect(clockShare(0)).toBe(0);
  expect(clockShare(0.65)).toBe(1);
  expect(clockShare(1)).toBe(1);
  expect(clockShare(0.4)).toBeGreaterThan(0.6);
});

test('the shadow comes as the header closes', () => {
  expect(shadowShare(-1)).toBe(0);
  expect(shadowShare(0.5)).toBe(0);
  expect(shadowShare(0.8)).toBeGreaterThan(0);
  expect(shadowShare(1)).toBe(1);
});

test('a time joining onto one line has its units cut to a letter', () => {
  expect(shortForm(['1\u00a0day', '11\u00a0hours'])).toEqual([
    { count: '1', space: '\u00a0', initial: 'd', rest: 'ay' },
    { count: '11', space: '\u00a0', initial: 'h', rest: 'ours' },
  ]);
  expect(shortForm(['23\u00a0hours', '59\u00a0min'])?.[1]).toEqual({
    count: '59',
    space: '\u00a0',
    initial: 'm',
    rest: 'in',
  });
});

test('other titles keep their words', () => {
  expect(shortForm(['less than', 'a minute'])).toBeNull();
  expect(shortForm(['No mornings', 'yet'])).toBeNull();
  expect(shortForm(['Codes and', 'tags'])).toBeNull();
  // One line has nothing to join, so it has no need to get shorter
  expect(shortForm(['11\u00a0hours'])).toBeNull();
});

test('the units are gone before the second line reaches the first', () => {
  expect(squeezeShare(0)).toBe(0);
  for (const share of SHARES) {
    if (swoop(share).up > 0.25) expect(squeezeShare(share)).toBe(1);
  }
});

test('a line too wide for its room is drawn smaller until it has squeezed', () => {
  expect(fitted(250, 200, 0)).toBe(0.8);
  expect(fitted(250, 200, 0.5)).toBe(0.9);
  expect(fitted(250, 200, 1)).toBe(1);
  expect(fitted(150, 200, 0)).toBe(1);
  // Before it has been measured
  expect(fitted(0, 0, 0)).toBe(1);
});

test('a page that scrolls a little gets the room to close its header all the way', () => {
  // Four alarms on an iPhone 17 Pro
  expect(roomToClose(897, 874, 120)).toBe(97);
  // Never short of it by a part of a point
  expect(roomToClose(897.4, 874, 120)).toBe(97);
});

test('a page that fits, or scrolls far enough by itself, gets no room', () => {
  expect(roomToClose(779, 874, 120)).toBe(0);
  expect(roomToClose(874, 874, 120)).toBe(0);
  expect(roomToClose(874.3, 874, 120)).toBe(0);
  expect(roomToClose(994, 874, 120)).toBe(0);
  expect(roomToClose(2000, 874, 120)).toBe(0);
});

test('a page gets no room before it has been measured', () => {
  expect(roomToClose(0, 0, 120)).toBe(0);
  expect(roomToClose(0, 874, 120)).toBe(0);
  expect(roomToClose(897, 0, 120)).toBe(0);
});
