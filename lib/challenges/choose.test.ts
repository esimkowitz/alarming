import type { Challenge, ChallengeType } from '../types';
import { MAX_CHALLENGES, placeOf, toggleChallenge } from './choose';

const make = (type: ChallengeType, level: Challenge['level'] = 'easy'): Challenge => ({
  type,
  level,
  targetIds: [],
});
const types = (challenges: Challenge[]) => challenges.map(({ type }) => type);

test('they are done in the order they were tapped', () => {
  const chosen = toggleChallenge(toggleChallenge([], 'memory'), 'math');
  expect(chosen).toEqual([make('memory'), make('math')]);
  expect([placeOf(chosen, 'memory'), placeOf(chosen, 'math')]).toEqual(['1st', '2nd']);
  expect(placeOf(chosen, 'qr')).toBeUndefined();
});

test('tapping one again takes it out, and the ones after it move up', () => {
  const chosen = [make('math'), make('qr'), make('memory')];
  expect(types(toggleChallenge(chosen, 'math'))).toEqual(['qr', 'memory']);
});

test('there is no room for a fourth', () => {
  const chosen = [make('math'), make('qr'), make('memory')];
  expect(chosen).toHaveLength(MAX_CHALLENGES);
  expect(toggleChallenge(chosen, 'nfc')).toBe(chosen);
});

test('changing the order keeps what was set for a challenge', () => {
  const before = [{ ...make('math', 'hard'), targetIds: ['a'] }, make('memory')];
  const without = toggleChallenge(before, 'math', before);
  expect(toggleChallenge(without, 'math', before)).toEqual([before[1], before[0]]);
});
