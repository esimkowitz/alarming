import type { ChallengeLevel } from '../types';

/** Also what VoiceOver says */
const PICTURES = [
  'sun',
  'moon',
  'cup',
  'sock',
  'key',
  'fish',
  'star',
  'heart',
  'house',
  'tree',
  'umbrella',
  'lightning',
] as const;
export type Picture = (typeof PICTURES)[number];

/** Of the board on an upright phone */
export const GRIDS: Record<ChallengeLevel, { columns: number; rows: number }> = {
  easy: { columns: 3, rows: 4 },
  medium: { columns: 4, rows: 4 },
  hard: { columns: 4, rows: 6 },
};

export const pairsFor = (level: ChallengeLevel) => (GRIDS[level].columns * GRIDS[level].rows) / 2;

export const headline = (isDone: boolean) => (isDone ? 'All found' : 'Find the pairs');

function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let last = shuffled.length - 1; last > 0; last--) {
    const other = Math.floor(Math.random() * (last + 1));
    [shuffled[last], shuffled[other]] = [shuffled[other], shuffled[last]];
  }
  return shuffled;
}

export function createDeck(level: ChallengeLevel): Picture[] {
  const chosen = shuffle(PICTURES).slice(0, pairsFor(level));
  return shuffle([...chosen, ...chosen]);
}

/** Cards are known by their place in the deck. */
export interface MemoryGame {
  /** Face up, but not found: at most two */
  open: number[];
  found: number[];
}

/** How long two different cards can be seen */
export const LOOK_MS = 900;

export const NEW_GAME: MemoryGame = { open: [], found: [] };

export function flipCard(deck: readonly Picture[], game: MemoryGame, card: number): MemoryGame {
  if (game.open.includes(card) || game.found.includes(card)) return game;

  const { open, found } = closeCards(game);
  const [first] = open;
  if (first === undefined) return { open: [card], found };
  return deck[first] === deck[card]
    ? { open: [], found: [...found, first, card] }
    : { open: [first, card], found };
}

/** Turns two different cards back over. */
export function closeCards(game: MemoryGame): MemoryGame {
  return game.open.length < 2 ? game : { ...game, open: [] };
}
