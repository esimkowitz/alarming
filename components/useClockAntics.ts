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

import type { Mood } from './ClockFace';
import type { Gaze } from './ClockGear';

/** What he does when tapped, one after the other */
const REACTIONS: { mood: Mood; ms: number }[] = [
  { mood: 'winking', ms: 700 },
  { mood: 'giggling', ms: 900 },
  { mood: 'startled', ms: 1100 },
];
/** Left, right, up and aside, as far as the pupils stay inside the eyes */
const GLANCES = [
  { x: -36, y: 0 },
  { x: 36, y: 0 },
  { x: 24, y: -30 },
  { x: -30, y: 22 },
];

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
  const pokes = useRef(0);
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
    if (Math.random() < 0.25) {
      makeFace('winking', 450);
      return;
    }
    const { x, y } = GLANCES[Math.floor(Math.random() * GLANCES.length)];
    const look = (to: number) =>
      withSequence(
        withTiming(to, { duration: 160 }),
        withDelay(900, withTiming(0, { duration: 200 }))
      );
    gazeX.set(look(x));
    gazeY.set(look(y));
  }, [makeFace, gazeX, gazeY]);

  const poke = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(console.error);
    const shake = (angle: number) =>
      withSequence(
        ...[-angle, angle, -angle / 2, angle / 2, 0].map((to) => withTiming(to, { duration: 70 }))
      );
    // Asleep, he only peeks
    if (!isAwake) {
      makeFace('oneEyeOpen', 1500);
      tilt.set(shake(3));
      return;
    }
    const { mood, ms } = REACTIONS[pokes.current++ % REACTIONS.length];
    makeFace(mood, ms);
    tilt.set(shake(mood === 'winking' ? 4 : 9));
  }, [isAwake, makeFace, tilt]);

  return useMemo(
    () => ({ isAwake, face, gaze, tilt, stir, poke }),
    [isAwake, face, gaze, tilt, stir, poke]
  );
}
