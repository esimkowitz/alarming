import type { ComponentType } from 'react';

import { SUMS_PER_CHALLENGE } from '@/lib/challenges/math';
import { pairsFor } from '@/lib/challenges/memory';
import type { Challenge, ChallengeType } from '@/lib/types';
import { MathChallenge } from './MathChallenge';
import { MemoryChallenge } from './MemoryChallenge';
import { ScanChallenge } from './ScanChallenge';
import { StandIn } from './StandIn';
import type { ChallengeProps } from './types';

interface ChallengeKind {
  Component: ComponentType<ChallengeProps>;
  /** How many things have to be right */
  steps: (challenge: Challenge) => number;
  isBuilt: boolean;
}

export const CHALLENGE_KINDS: Record<ChallengeType, ChallengeKind> = {
  math: { Component: MathChallenge, steps: () => SUMS_PER_CHALLENGE, isBuilt: true },
  memory: { Component: MemoryChallenge, steps: ({ level }) => pairsFor(level), isBuilt: true },
  qr: { Component: ScanChallenge, steps: () => 1, isBuilt: true },
  nfc: { Component: StandIn, steps: () => 1, isBuilt: false },
};
