import type { Challenge } from '@/lib/types';

/**
 * All a challenge has to do is to say when something was right. The frame around it counts, gives
 * more time and moves on.
 */
export interface ChallengeProps {
  challenge: Challenge;
  /** How many steps are right so far */
  done: number;
  total: number;
  onStep: () => void;
}
