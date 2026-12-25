import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Mood } from './ClockFace';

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
  /** The face he makes for a moment, or null for his usual one */
  face: Mood | null;
  /** Where his pupils are, from the middle of the eyes */
  gazeX: SharedValue<number>;
  gazeY: SharedValue<number>;
  /** In degrees, as he shakes */
  tilt: SharedValue<number>;
  poke: () => void;
}

/** The clock looks around and winks now and then, and answers a tap. */
export function useClockAntics(isAwake: boolean): ClockAntics {
  const reduceMotion = useReducedMotion();
  const [face, setFace] = useState<Mood | null>(null);
  const gazeX = useSharedValue(0);
  const gazeY = useSharedValue(0);
  const tilt = useSharedValue(0);
  const pokes = useRef(0);
  const faceTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  const makeFace = useCallback((mood: Mood, ms: number) => {
    clearTimeout(faceTimeout.current);
    setFace(mood);
    faceTimeout.current = setTimeout(() => setFace(null), ms);
  }, []);

  useEffect(() => () => clearTimeout(faceTimeout.current), []);

  useEffect(() => {
    // Nothing moves on its own while he sleeps, or with Reduce Motion on
    if (!isAwake || reduceMotion) return;
    let timeout: ReturnType<typeof setTimeout>;
    const later = () => {
      timeout = setTimeout(
        () => {
          if (Math.random() < 0.25) {
            makeFace('winking', 450);
          } else {
            const { x, y } = GLANCES[Math.floor(Math.random() * GLANCES.length)];
            const look = (to: number) =>
              withSequence(
                withTiming(to, { duration: 160 }),
                withDelay(900, withTiming(0, { duration: 200 }))
              );
            gazeX.set(look(x));
            gazeY.set(look(y));
          }
          later();
        },
        2500 + Math.random() * 4000
      );
    };
    later();
    return () => clearTimeout(timeout);
  }, [isAwake, reduceMotion, makeFace, gazeX, gazeY]);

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

  return { face, gazeX, gazeY, tilt, poke };
}
