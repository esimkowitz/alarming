import type { ComponentType } from 'react';

import type { Challenge, ChallengeType } from '@/lib/types';
import { StandIn } from './StandIn';
import type { ChallengeProps } from './types';

interface ChallengeKind {
  Component: ComponentType<ChallengeProps>;
  /** How many things have to be right */
  steps: (challenge: Challenge) => number;
}

const standIn: ChallengeKind = { Component: StandIn, steps: () => 3 };

export const CHALLENGE_KINDS: Record<ChallengeType, ChallengeKind> = {
  math: standIn,
  memory: standIn,
  qr: { ...standIn, steps: () => 1 },
  nfc: { ...standIn, steps: () => 1 },
};
