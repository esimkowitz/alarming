import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { describeToGo } from '@/lib/utils/challengeProgress';

interface UseStepsProps {
  /** Which challenge. Counting starts over with another one. */
  number: number;
  total: number;
  /** After every step but the last */
  onProgress?: () => void;
  onFinish: () => void;
  /** Without saying after each step how many are left */
  isQuiet?: boolean;
}

/** Counts what was right in a challenge, and lets people feel and hear it. */
export function useSteps({ number, total, onProgress, onFinish, isQuiet }: UseStepsProps) {
  const [steps, setSteps] = useState({ number, done: 0 });
  // A second step can come before the screen has updated
  const counted = useRef({ number, done: 0 });

  const onStep = () => {
    if (counted.current.number !== number) counted.current = { number, done: 0 };
    if (counted.current.done >= total) return;

    counted.current.done += 1;
    const { done } = counted.current;
    setSteps({ number, done });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(console.error);
    const toGo = describeToGo(done, total);
    if (toGo && !isQuiet) AccessibilityInfo.announceForAccessibility(toGo);

    if (done < total) onProgress?.();
    else onFinish();
  };

  return { done: steps.number === number ? steps.done : 0, onStep };
}
