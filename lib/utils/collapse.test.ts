import { clockShare, shadowShare, swoop } from './collapse';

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
