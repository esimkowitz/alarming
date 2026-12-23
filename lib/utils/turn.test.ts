import { turnTo } from './turn';

test.each([
  [0, 90, 90],
  [90, 0, 0],
  // Past 12 it keeps going the same way, not all the way back
  [354, 6, 366],
  [6, 354, -6],
  // Also after many turns
  [726, 354, 714],
  [-366, 6, -354],
])('from %i to %i ends at %i', (from, to, expected) => {
  expect(turnTo(from, to)).toBe(expected);
});
