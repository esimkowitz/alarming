import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { countStep, doneIn, NO_STEPS, type Run } from '@/lib/challenges/steps';
import { describeToGo } from '@/lib/utils/challengeProgress';

interface UseStepsProps {
  /** What is being solved. Counting starts over with something else. */
  run: Run;
  total: number;
  /** After every step but the last */
  onProgress?: () => void;
  onFinish: () => void;
  /** Without saying after each step how many are left */
  isQuiet?: boolean;
}

/** Counts what was right in a challenge, and lets people feel and hear it. */
export function useSteps({ run, total, onProgress, onFinish, isQuiet }: UseStepsProps) {
  const [steps, setSteps] = useState(NO_STEPS);
  // A second step can come before the screen has updated
  const counted = useRef(NO_STEPS);

  const onStep = () => {
    const next = countStep(counted.current, run, total);
    if (!next) return;

    counted.current = next;
    const { done } = next;
    setSteps(next);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(console.error);
    const toGo = describeToGo(done, total);
    if (toGo && !isQuiet) AccessibilityInfo.announceForAccessibility(toGo);

    if (done < total) onProgress?.();
    else onFinish();
  };

  return { done: doneIn(steps, run), onStep };
}
