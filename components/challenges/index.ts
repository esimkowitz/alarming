import type { ComponentType } from 'react';

import { SUMS_PER_CHALLENGE } from '@/lib/challenges/math';
import { MAZE_STEPS } from '@/lib/challenges/maze';
import { pairsFor } from '@/lib/challenges/memory';
import { sentenceFor, wordsIn } from '@/lib/challenges/typing';
import type { Challenge, ChallengeType } from '@/lib/types';
import { MathChallenge } from './MathChallenge';
import { MazeChallenge } from './MazeChallenge';
import { MemoryChallenge } from './MemoryChallenge';
import { ScanChallenge } from './ScanChallenge';
import { TagChallenge } from './TagChallenge';
import type { ChallengeProps } from './types';
import { TypingChallenge } from './TypingChallenge';

interface ChallengeKind {
  Component: ComponentType<ChallengeProps>;
  /** How many things have to be right */
  steps: (challenge: Challenge) => number;
  /** Says what to do, where counting the steps would not help */
  heading?: string;
}

export const CHALLENGE_KINDS: Record<ChallengeType, ChallengeKind> = {
  math: { Component: MathChallenge, steps: () => SUMS_PER_CHALLENGE },
  memory: { Component: MemoryChallenge, steps: ({ level }) => pairsFor(level) },
  qr: { Component: ScanChallenge, steps: () => 1 },
  nfc: { Component: TagChallenge, steps: () => 1 },
  typing: {
    Component: TypingChallenge,
    // Each word sharpens the sentence and gives more time
    steps: (challenge) => wordsIn(sentenceFor(challenge)),
    heading: 'One sentence',
  },
  maze: { Component: MazeChallenge, steps: () => MAZE_STEPS, heading: 'Find the way out' },
};
