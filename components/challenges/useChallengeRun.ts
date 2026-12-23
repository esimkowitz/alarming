import { useState } from 'react';

import { SUMS_INSTEAD } from '@/lib/challenges/math';
import type { Challenge } from '@/lib/types';
import { CHALLENGE_KINDS } from './index';
import { useSteps } from './useSteps';

/** Longer than the math challenge, and not easy, so that they are never a shortcut */
const SUMS: Challenge = { type: 'math', level: 'medium', targetIds: [] };

interface UseChallengeRunProps {
  challenge: Challenge | undefined;
  /** Its place in the chain, from 0 */
  number: number;
  /** After every step but the last */
  onProgress?: () => void;
  onFinish: () => void;
}

/** Runs one challenge, or sums in its place when it cannot be done, such as without its code. */
export function useChallengeRun({ challenge, number, ...events }: UseChallengeRunProps) {
  const [sumsFor, setSumsFor] = useState<number | null>(null);
  const isSums = sumsFor === number;

  const current = isSums ? SUMS : challenge;
  const kind = current && CHALLENGE_KINDS[current.type];
  const total = isSums ? SUMS_INSTEAD : current && kind ? kind.steps(current) : 1;
  const { done, onStep } = useSteps({ number, total, ...events });

  return {
    Component: kind?.Component,
    /** What the component needs */
    props: current && { challenge: current, done, total, onStep, onSums: () => setSumsFor(number) },
    done,
    total,
  };
}
