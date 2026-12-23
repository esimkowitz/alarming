import { CHALLENGE_INFO } from './info';
import { createSums } from './math';

test('the example of a level looks like the sums it gives', () => {
  const shape = (text: string) => text.replace(/\d+/g, '0');
  for (const level of ['easy', 'medium', 'hard'] as const) {
    const [sum] = createSums(level);
    expect(shape(CHALLENGE_INFO.math.levels![level])).toBe(shape(sum.text));
  }
});

test('memory says how many pairs there are', () => {
  expect(CHALLENGE_INFO.memory.levels).toEqual({
    easy: '6 pairs',
    medium: '8 pairs',
    hard: '12 pairs',
  });
});
