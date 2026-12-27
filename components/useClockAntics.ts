import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Easing,
  type SharedValue,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { createStore, type StoreApi } from 'zustand';

import { createAntics, type Step, STEP_PACE, type TEMPERS } from '@/lib/clock/antics';
import type { Mood } from '@/lib/clock/faces';
import type { Gaze } from './ClockGear';

export interface ClockAntics {
  isAwake: boolean;
  /**
   * The face he makes for a moment, or null for his usual one. Only `LivelyClock` follows it, so that
   * a wink does not draw the whole page again.
   */
  face: StoreApi<Mood | null>;
  gaze: Gaze;
  /** In degrees, as he shakes */
  tilt: SharedValue<number>;
  /** Winks or looks around now and then, until the returned function is called */
  live: () => () => void;
  /** A tap on him */
  poke: () => void;
}

/** What the clock of a page does, for `LivelyClock` and for what is tapped to reach him. */
export function useClockAntics(
  isAwake: boolean,
  temper: keyof typeof TEMPERS = 'cheerful'
): ClockAntics {
  const [face] = useState(() => createStore<Mood | null>()(() => null));
  const gazeX = useSharedValue(0);
  const gazeY = useSharedValue(0);
  const gaze = useMemo(() => ({ x: gazeX, y: gazeY }), [gazeX, gazeY]);
  const tilt = useSharedValue(0);

  const antics = useMemo(
    () =>
      createAntics(
        {
          makeFace: (mood) => {
            face.setState(mood, true);
            gazeX.set(0);
            gazeY.set(0);
          },
          tilt: (steps) => tilt.set(play(steps)),
          look: (by, steps) => {
            gazeX.set(play(steps, by.x));
            gazeY.set(play(steps, by.y));
          },
        },
        temper
      ),
    [face, tilt, gazeX, gazeY, temper]
  );
  useEffect(() => antics.leave, [antics]);

  const poke = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(console.error);
    antics.poke(isAwake);
  }, [antics, isAwake]);

  return useMemo(
    () => ({ isAwake, face, gaze, tilt, live: antics.live, poke }),
    [isAwake, face, gaze, tilt, antics, poke]
  );
}

/** Goes through the steps one after the other */
const play = (steps: Step[], scale = 1) =>
  withSequence(
    ...steps.map(({ to, ms }) =>
      withTiming(to * scale, { duration: ms, easing: Easing.bezier(...STEP_PACE) })
    )
  );
