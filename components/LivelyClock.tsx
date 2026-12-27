import { useIsFocused } from 'expo-router';
import { type ComponentProps, useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useStore } from 'zustand';

import { stirDelay } from '@/lib/clock/antics';
import { ClockFace } from './ClockFace';
import type { ClockAntics } from './useClockAntics';

type LivelyClockProps = Omit<ComponentProps<typeof ClockFace>, 'gaze'> & { antics: ClockAntics };

/** The clock, looking around and winking now and then while its page is the one on screen. */
export function LivelyClock({ antics, mood, ...clock }: LivelyClockProps) {
  const { isAwake, tilt, stir } = antics;
  const face = useStore(antics.face);
  const isFocused = useIsFocused();
  const reduceMotion = useReducedMotion();
  // Nothing moves on its own while he sleeps, or with Reduce Motion on
  const isLively = isAwake && isFocused && !reduceMotion;

  useEffect(() => {
    if (!isLively) return;
    let timeout: ReturnType<typeof setTimeout>;
    const later = () => {
      timeout = setTimeout(() => {
        stir();
        later();
      }, stirDelay());
    };
    later();
    return () => clearTimeout(timeout);
  }, [isLively, stir]);

  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));

  return (
    <Animated.View style={shake}>
      <ClockFace {...clock} mood={face ?? mood} gaze={antics.gaze} />
    </Animated.View>
  );
}
