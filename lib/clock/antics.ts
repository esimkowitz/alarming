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

interface Point {
  x: number;
  y: number;
}

/** What the app and the website each do in their own way */
export interface ClockBody {
  /** Makes a face, or his usual one again with null. His pupils are where they belong in it, which ends any look. */
  makeFace(mood: Mood | null): void;
  /** Turns all of him, in degrees */
  tilt(steps: Step[]): void;
  /** Moves the pupils by so much from where they belong: not at all at 0, and all of it at 1 */
  look(by: Point, steps: Step[]): void;
}

interface Reaction {
  mood: Mood;
  /** How long he makes the face */
  ms: number;
  /** How far he shakes, in degrees */
  shake: number;
  /** Where he looks during it, on a face that looks around. `ms` must leave time for him to look back. */
  look?: Point;
}

interface Temper {
  /** What he does when tapped, one after the other */
  reactions: Reaction[];
  /** Where he looks on his own, as far as the pupils stay inside the eyes */
  glances: Point[];
  /** How often he winks instead */
  winks: number;
}

export const TEMPERS = {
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

/** Asleep, he only peeks */
const PEEK: Reaction = { mood: 'oneEyeOpen', ms: 1500, shake: 3 };

const WINK_MS = 450;
/** Goes there, stays a while, and comes back */
const GLANCE: Step[] = [
  { to: 1, ms: 160 },
  { to: 1, ms: 900 },
  { to: 0, ms: 200 },
];
/** The same, once his new face has been seen */
const LATER_GLANCE: Step[] = [{ to: 0, ms: 350 }, ...GLANCE];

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

export function createAntics(body: ClockBody, temper: keyof typeof TEMPERS = 'cheerful'): Antics {
  const { reactions, glances, winks }: Temper = TEMPERS[temper];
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
    if (Math.random() < winks) makeFace('winking', WINK_MS);
    else body.look(glances[Math.floor(Math.random() * glances.length)], GLANCE);
  };

  return {
    poke(isAwake) {
      const { mood, ms, shake, look } = isAwake ? reactions[taps++ % reactions.length] : PEEK;
      makeFace(mood, ms);
      body.tilt(shakeBy(shake));
      if (look) body.look(look, LATER_GLANCE);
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
