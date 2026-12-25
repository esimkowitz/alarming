import type { ChallengeLevel, ChallengeType } from '../types';
import { MAZE_SIZES } from './maze';
import { pairsFor } from './memory';
import { SENTENCES, wordsIn } from './typing';

interface ChallengeInfo {
  name: string;
  description: string;
  /** What each level is like, for challenges that have them */
  levels?: Record<ChallengeLevel, string>;
}

const sizeOf = (level: ChallengeLevel) =>
  `${MAZE_SIZES[level].columns} × ${MAZE_SIZES[level].rows}`;

export const CHALLENGE_INFO: Record<ChallengeType, ChallengeInfo> = {
  math: {
    name: 'Math',
    description: 'Three sums, no calculator',
    levels: { easy: '24 + 7', medium: '43 + 59', hard: '7 × 8 + 36' },
  },
  qr: { name: 'Scan', description: 'A code you put far from bed' },
  memory: {
    name: 'Memory',
    description: 'Find the matching pairs',
    levels: {
      easy: `${pairsFor('easy')} pairs`,
      medium: `${pairsFor('medium')} pairs`,
      hard: `${pairsFor('hard')} pairs`,
    },
  },
  nfc: { name: 'Tap a tag', description: 'Touch an NFC tag' },
  typing: {
    name: 'Typing',
    description: 'Copy a sentence, no mistakes',
    levels: {
      easy: `${wordsIn(SENTENCES.easy)} words`,
      medium: `${wordsIn(SENTENCES.medium)} words`,
      hard: `${wordsIn(SENTENCES.hard)} words`,
    },
  },
  maze: {
    name: 'Maze',
    description: 'Find the way out',
    levels: {
      easy: sizeOf('easy'),
      medium: sizeOf('medium'),
      hard: sizeOf('hard'),
    },
  },
};
