import type { ComponentType } from 'react';

import { SUMS_PER_CHALLENGE } from '@/lib/challenges/math';
import { pairsFor } from '@/lib/challenges/memory';
import type { Challenge, ChallengeType } from '@/lib/types';
import { MathChallenge } from './MathChallenge';
import { MemoryChallenge } from './MemoryChallenge';
import { ScanChallenge } from './ScanChallenge';
import { TagChallenge } from './TagChallenge';
import type { ChallengeProps } from './types';

interface ChallengeKind {
  Component: ComponentType<ChallengeProps>;
  /** How many things have to be right */
  steps: (challenge: Challenge) => number;
}

export const CHALLENGE_KINDS: Record<ChallengeType, ChallengeKind> = {
  math: { Component: MathChallenge, steps: () => SUMS_PER_CHALLENGE },
  memory: { Component: MemoryChallenge, steps: ({ level }) => pairsFor(level) },
  qr: { Component: ScanChallenge, steps: () => 1 },
  nfc: { Component: TagChallenge, steps: () => 1 },
};
