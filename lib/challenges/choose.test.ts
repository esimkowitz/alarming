import type { Challenge, ChallengeType } from '../types';
import { challengesFor, placeOf, putChallenge, removeChallenge } from './choose';

const make = (type: ChallengeType, level: Challenge['level'] = 'easy'): Challenge => ({
  type,
  level,
  targetIds: [],
});
const types = (challenges: Challenge[]) => challenges.map(({ type }) => type);

test('a new challenge goes where it was told to', () => {
  const chosen = [make('math'), make('memory')];
  expect(types(putChallenge(chosen, make('qr'), 2))).toEqual(['math', 'memory', 'qr']);
  expect(types(putChallenge(chosen, make('qr'), 0))).toEqual(['qr', 'math', 'memory']);
});

test('changing one keeps its place, and never adds it twice', () => {
  const chosen = [make('math'), make('memory')];
  expect(putChallenge(chosen, make('math', 'hard'), 0)).toEqual([
    make('math', 'hard'),
    make('memory'),
  ]);
});

test('moving one keeps what was set for all of them', () => {
  const chosen = [make('math', 'hard'), make('memory', 'medium'), make('qr')];
  expect(putChallenge(chosen, chosen[0], 2)).toEqual([chosen[1], chosen[2], chosen[0]]);
  expect(putChallenge(chosen, chosen[2], 0)).toEqual([chosen[2], chosen[0], chosen[1]]);
});

test('the ones after a removed one move up', () => {
  const chosen = removeChallenge([make('math'), make('qr'), make('memory')], 'math');
  expect(types(chosen)).toEqual(['qr', 'memory']);
  expect([placeOf(chosen, 'qr'), placeOf(chosen, 'memory'), placeOf(chosen, 'math')]).toEqual([
    '1st',
    '2nd',
    undefined,
  ]);
});

test('an alarm without a challenge gets easy math, and one with them keeps them', () => {
  expect(challengesFor({ challenges: [] })).toEqual([
    { type: 'math', level: 'easy', targetIds: [] },
  ]);
  const own = [{ type: 'memory' as const, level: 'hard' as const, targetIds: [] }];
  expect(challengesFor({ challenges: own })).toBe(own);
});
