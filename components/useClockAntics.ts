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

interface Point {
  x: number;
  y: number;
}

interface Temper {
  /** What he does when tapped, one after the other */
  reactions: {
    mood: Mood;
    ms: number;
    shake: number;
    /** Where he looks during it, on a face whose pupils move. `ms` must leave time for him to look back. */
    look?: Point;
  }[];
  /** Where he looks on his own, as far as the pupils stay inside the eyes */
  glances: Point[];
  /** How often he winks instead */
  winks: number;
}

const TEMPERS = {
  cheerful: {
    reactions: [
      { mood: 'winking', ms: 700, shake: 4 },
      { mood: 'giggling', ms: 900, shake: 9 },
      { mood: 'startled', ms: 1100, shake: 9 },
    ],
    // Left, right, up and aside
    glances: [
      { x: -36, y: 0 },
      { x: 36, y: 0 },
      { x: 24, y: -30 },
      { x: -30, y: 22 },
    ],
    winks: 0.25,
  },
  upset: {
    reactions: [
      { mood: 'brave', ms: 700, shake: 4 },
      { mood: 'sobbing', ms: 900, shake: 9 },
      { mood: 'dismayed', ms: 1100, shake: 9 },
      { mood: 'hopeful', ms: 1300, shake: 4 },
      // Up at you, then down at the add button
      { mood: 'pleading', ms: 1800, shake: 3, look: { x: 12, y: 58 } },
    ],
    // Left, right, at the add button and at his feet. His pupils are already low.
    glances: [
      { x: -30, y: 4 },
      { x: 30, y: 4 },
      { x: 28, y: 14 },
      { x: 0, y: 16 },
    ],
    winks: 0,
  },
} satisfies Record<string, Temper>;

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
export function useClockAntics(
  isAwake: boolean,
  temper: keyof typeof TEMPERS = 'cheerful'
): ClockAntics {
  const { reactions, glances, winks }: Temper = TEMPERS[temper];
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

  const look = useCallback(
    ({ x, y }: Point, wait = 0) => {
      const glance = (to: number) =>
        withSequence(
          withDelay(wait, withTiming(to, { duration: 160 })),
          withDelay(900, withTiming(0, { duration: 200 }))
        );
      gazeX.set(glance(x));
      gazeY.set(glance(y));
    },
    [gazeX, gazeY]
  );

  const stir = useCallback(() => {
    if (Math.random() < winks) {
      makeFace('winking', 450);
      return;
    }
    look(glances[Math.floor(Math.random() * glances.length)]);
  }, [makeFace, look, glances, winks]);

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
    const { mood, ms, shake: angle, look: at } = reactions[pokes.current++ % reactions.length];
    makeFace(mood, ms);
    tilt.set(shake(angle));
    // Ends the last look, which could be too far for the pupils of the next face
    gazeX.set(0);
    gazeY.set(0);
    if (at) look(at, 350);
  }, [isAwake, makeFace, tilt, reactions, look, gazeX, gazeY]);

  return useMemo(
    () => ({ isAwake, face, gaze, tilt, stir, poke }),
    [isAwake, face, gaze, tilt, stir, poke]
  );
}
