/**
 * What the clock does when he is tapped, and on his own. The app and the website both follow this, so
 * nothing here may need React or anything else of the app. Each has a `Body` that carries it out.
 */
import type { Mood } from './faces';

/** A part of a movement: to where, and how long that takes */
export interface Step {
  to: number;
  ms: number;
}

/** How movements start and end, as the control points of a CSS `cubic-bezier` */
export type Pace = readonly [x1: number, y1: number, x2: number, y2: number];
/** Each step of a movement */
export const STEP_PACE: Pace = [0.455, 0.03, 0.515, 0.955];
/** The hands, as they turn to another time */
export const HANDS_TURN: { ms: number; pace: Pace } = { ms: 600, pace: [0.65, 0, 0.35, 1] };

/** What the app and the website each do in their own way */
export interface ClockBody {
  /** Makes a face, or his usual one again with null */
  makeFace(mood: Mood | null): void;
  /** Turns all of him, in degrees */
  tilt(steps: Step[]): void;
  /** Moves the pupils between where they usually are, at 0, and `there`, at 1 */
  look(there: { x: number; y: number }, steps: Step[]): void;
}

interface Reaction {
  mood: Mood;
  /** How long he makes the face */
  ms: number;
  /** How far he shakes, in degrees */
  shake: number;
}

/** What he does when tapped, one after the other */
const REACTIONS: Reaction[] = [
  { mood: 'winking', ms: 700, shake: 4 },
  { mood: 'giggling', ms: 900, shake: 9 },
  { mood: 'startled', ms: 1100, shake: 9 },
];
/** Asleep, he only peeks */
const PEEK: Reaction = { mood: 'oneEyeOpen', ms: 1500, shake: 3 };

const WINK_MS = 450;
/** Left, right, up and aside, as far as the pupils stay inside the eyes. From the middle of an awake eye. */
export const GLANCES = [
  { x: -36, y: 0 },
  { x: 36, y: 0 },
  { x: 24, y: -30 },
  { x: -30, y: 22 },
];
/** Goes there, stays a while, and comes back */
const GLANCE: Step[] = [
  { to: 1, ms: 160 },
  { to: 1, ms: 900 },
  { to: 0, ms: 200 },
];

const shakeBy = (angle: number): Step[] =>
  [-angle, angle, -angle / 2, angle / 2, 0].map((to) => ({ to, ms: 70 }));

export interface Antics {
  /** A tap on him */
  poke: (isAwake: boolean) => void;
  /** Winks or looks around now and then, whenever `mayStir`, until the returned function is called */
  live: (mayStir?: () => boolean) => () => void;
  /** Stops the face he makes, as he is going away */
  leave: () => void;
}

export function createAntics(body: ClockBody): Antics {
  let taps = 0;
  let faceTimer: ReturnType<typeof setTimeout> | undefined;

  const makeFace = (mood: Mood, ms: number) => {
    clearTimeout(faceTimer);
    body.makeFace(mood);
    faceTimer = setTimeout(() => {
      faceTimer = undefined;
      body.makeFace(null);
    }, ms);
  };

  const stir = () => {
    // Not in the middle of a face he makes
    if (faceTimer !== undefined) return;
    if (Math.random() < 0.25) makeFace('winking', WINK_MS);
    else body.look(GLANCES[Math.floor(Math.random() * GLANCES.length)], GLANCE);
  };

  return {
    poke(isAwake) {
      const { mood, ms, shake } = isAwake ? REACTIONS[taps++ % REACTIONS.length] : PEEK;
      makeFace(mood, ms);
      body.tilt(shakeBy(shake));
    },
    live(mayStir = () => true) {
      let timer: ReturnType<typeof setTimeout>;
      const later = () => {
        timer = setTimeout(
          () => {
            if (mayStir()) stir();
            later();
          },
          2500 + Math.random() * 4000
        );
      };
      later();
      return () => clearTimeout(timer);
    },
    leave() {
      clearTimeout(faceTimer);
      faceTimer = undefined;
    },
  };
}
