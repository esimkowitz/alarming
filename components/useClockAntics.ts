import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type SharedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { createStore, type StoreApi } from 'zustand';

import { GLANCE_MS, nextStir, reactionTo, SHAKE_MS, shakeTurns } from '@/lib/clock/antics';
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
  /** Winks, or looks somewhere for a moment */
  stir: () => void;
  /** A tap on him */
  poke: () => void;
}

/** What the clock of a page does, for `LivelyClock` and for what is tapped to reach him. */
export function useClockAntics(isAwake: boolean): ClockAntics {
  const [face] = useState(() => createStore<Mood | null>()(() => null));
  const gazeX = useSharedValue(0);
  const gazeY = useSharedValue(0);
  const gaze = useMemo(() => ({ x: gazeX, y: gazeY }), [gazeX, gazeY]);
  const tilt = useSharedValue(0);
  const taps = useRef(0);
  const faceTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  const makeFace = useCallback(
    (mood: Mood, ms: number) => {
      clearTimeout(faceTimeout.current);
      face.setState(mood);
      faceTimeout.current = setTimeout(() => face.setState(null), ms);
    },
    [face]
  );

  useEffect(() => () => clearTimeout(faceTimeout.current), []);

  const stir = useCallback(() => {
    const next = nextStir();
    if ('wink' in next) {
      makeFace('winking', next.wink);
      return;
    }
    const look = (to: number) =>
      withSequence(
        withTiming(to, { duration: GLANCE_MS.there }),
        withDelay(GLANCE_MS.stay, withTiming(0, { duration: GLANCE_MS.back }))
      );
    gazeX.set(look(next.glance.x));
    gazeY.set(look(next.glance.y));
  }, [makeFace, gazeX, gazeY]);

  const poke = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(console.error);
    const { mood, ms, shake } = reactionTo(taps.current++, isAwake);
    makeFace(mood, ms);
    tilt.set(
      withSequence(...shakeTurns(shake).map((to) => withTiming(to, { duration: SHAKE_MS })))
    );
  }, [isAwake, makeFace, tilt]);

  return useMemo(
    () => ({ isAwake, face, gaze, tilt, stir, poke }),
    [isAwake, face, gaze, tilt, stir, poke]
  );
}
