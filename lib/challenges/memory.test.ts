import type { ChallengeLevel } from '../types';
import { closeCards, createDeck, flipCard, NEW_GAME, pairsFor, type MemoryGame } from './memory';

const DECK = ['sun', 'key', 'sun', 'key', 'cup', 'cup'] as const;
const play = (...cards: number[]) =>
  cards.reduce<MemoryGame>((game, card) => flipCard(DECK, game, card), NEW_GAME);

test.each<[ChallengeLevel, number]>([
  ['easy', 6],
  ['medium', 8],
  ['hard', 12],
])('%s has %i pairs, and every picture exactly twice', (level, pairs) => {
  const deck = createDeck(level);
  expect(pairsFor(level)).toBe(pairs);
  expect(deck).toHaveLength(pairs * 2);
  for (const picture of new Set(deck)) {
    expect(deck.filter((other) => other === picture)).toHaveLength(2);
  }
});

test('decks are shuffled', () => {
  const decks = new Set(Array.from({ length: 20 }, () => createDeck('easy').join()));
  expect(decks.size).toBeGreaterThan(15);
});

test('two of the same are found and stay', () => {
  expect(play(0, 2)).toEqual({ open: [], found: [0, 2] });
});

test('two different ones stay open until they are closed', () => {
  const game = play(0, 1);
  expect(game).toEqual({ open: [0, 1], found: [] });
  expect(closeCards(game)).toEqual(NEW_GAME);
});

test('a third card closes the two before it, so nobody has to wait', () => {
  expect(play(0, 1, 4)).toEqual({ open: [4], found: [] });
});

test('closing leaves a single open card and the found ones alone', () => {
  const game = play(0, 2, 1);
  expect(closeCards(game)).toEqual(game);
});

test('tapping an open or a found card does nothing', () => {
  expect(play(0, 0)).toEqual({ open: [0], found: [] });
  expect(play(0, 2, 0)).toEqual({ open: [], found: [0, 2] });
  // Also not with two others open
  expect(play(0, 2, 1, 4, 0)).toEqual({ open: [1, 4], found: [0, 2] });
});
