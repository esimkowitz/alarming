import { useRef, useState } from 'react';

import { SUMS_INSTEAD } from '@/lib/challenges/math';
import type { Challenge, ChallengeResult, FallbackReason } from '@/lib/types';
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
  onFinish: (result: ChallengeResult) => void;
}

/** Runs one challenge, or sums in its place when it cannot be done, such as without its code. */
export function useChallengeRun({ challenge, number, onProgress, onFinish }: UseChallengeRunProps) {
  const [gaveUp, setGaveUp] = useState<{ number: number; reason: FallbackReason } | null>(null);
  const isSums = gaveUp?.number === number;
  // In what is being solved now, so they start over with the next one and with the sums
  const wrong = useRef({ number, mistakes: 0 });

  const current = isSums ? SUMS : challenge;
  const kind = current && CHALLENGE_KINDS[current.type];
  const total = isSums ? SUMS_INSTEAD : current && kind ? kind.steps(current) : 1;
  const { done, onStep } = useSteps({
    run: { number, isSums },
    total,
    // It would talk over the letters being typed
    isQuiet: current?.type === 'typing',
    onProgress,
    onFinish: () =>
      onFinish({
        mistakes: wrong.current.number === number ? wrong.current.mistakes : 0,
        fallback: isSums
          ? { type: SUMS.type, level: SUMS.level, reason: gaveUp.reason }
          : undefined,
      }),
  });

  const onMistake = () => {
    if (wrong.current.number !== number) wrong.current = { number, mistakes: 0 };
    wrong.current.mistakes += 1;
  };
  const onFallback = (reason: FallbackReason) => {
    wrong.current = { number, mistakes: 0 };
    setGaveUp({ number, reason });
  };

  return {
    Component: kind?.Component,
    /** What the component needs */
    props: current && { challenge: current, done, total, onStep, onMistake, onFallback },
    done,
    total,
    heading: kind?.heading,
  };
}
