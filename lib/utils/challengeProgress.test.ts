import { describeToGo, shareDone } from './challengeProgress';

test.each([
  [0, 3, 'Three to go'],
  [1, 3, 'Two to go'],
  [2, 3, 'Last one'],
  [3, 3, 'Done'],
  [0, 20, '20 to go'],
  // One thing to do needs no counting
  [0, 1, null],
  [1, 1, 'Done'],
])('%i of %i done: %s', (done, total, expected) => {
  expect(describeToGo(done, total)).toBe(expected);
});

test('the share counts every challenge the same, however many steps it has', () => {
  expect(shareDone({ number: 0, count: 1, done: 1, total: 4 })).toBe(0.25);
  expect(shareDone({ number: 1, count: 2, done: 0, total: 12 })).toBe(0.5);
  expect(shareDone({ number: 1, count: 2, done: 1, total: 2 })).toBe(0.75);
  expect(shareDone({ number: 1, count: 2, done: 2, total: 2 })).toBe(1);
});
