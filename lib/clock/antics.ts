/**
 * What the clock does when he is tapped, and on his own. The app and the website both follow these, so
 * nothing here may need React or anything else of the app.
 */
import type { Mood } from './faces';

export interface Reaction {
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

/** What he does at a tap, after so many others */
export const reactionTo = (taps: number, isAwake: boolean): Reaction =>
  isAwake ? REACTIONS[taps % REACTIONS.length] : PEEK;

/** Where he turns to as he shakes, in degrees, each in `SHAKE_MS` */
export const shakeTurns = (angle: number) => [-angle, angle, -angle / 2, angle / 2, 0];
export const SHAKE_MS = 70;

/** Left, right, up and aside, as far as the pupils stay inside the eyes */
const GLANCES = [
  { x: -36, y: 0 },
  { x: 36, y: 0 },
  { x: 24, y: -30 },
  { x: -30, y: 22 },
];
export const GLANCE_MS = { there: 160, stay: 900, back: 200 };

type Stir = { wink: number } | { glance: { x: number; y: number } };

/** What he does on his own now and then: winks for so long, or looks somewhere */
export const nextStir = (random = Math.random): Stir =>
  random() < 0.25 ? { wink: 450 } : { glance: GLANCES[Math.floor(random() * GLANCES.length)] };

/** How long until he does that again */
export const stirDelay = (random = Math.random) => 2500 + random() * 4000;
