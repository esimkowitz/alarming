import type { ChallengeLevel, ChallengeType } from '../types';
import { pairsFor } from './memory';

interface ChallengeInfo {
  name: string;
  description: string;
  /** What each level is like, for challenges that have them */
  levels?: Record<ChallengeLevel, string>;
}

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
};
