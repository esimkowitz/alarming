import { countStep, doneIn, NO_STEPS, type StepCount } from './steps';

const maze = { number: 0, isSums: false };
const sums = { number: 0, isSums: true };

const count = (times: number, run: typeof maze, total: number, from: StepCount = NO_STEPS) => {
  let steps = from;
  for (let i = 0; i < times; i += 1) steps = countStep(steps, run, total) ?? steps;
  return steps;
};

test('steps are counted up to the total', () => {
  expect(doneIn(count(2, maze, 3), maze)).toBe(2);
  expect(countStep(count(3, maze, 3), maze, 3)).toBeNull();
});

test('the next challenge starts at 0', () => {
  expect(doneIn(count(2, maze, 3), { number: 1, isSums: false })).toBe(0);
});

test('sums in place of a started challenge start at 0, and all of them are needed', () => {
  const started = count(2, maze, 3);
  expect(doneIn(started, sums)).toBe(0);
  expect(doneIn(count(4, sums, 5, started), sums)).toBe(4);
  expect(doneIn(count(5, sums, 5, started), sums)).toBe(5);
});
