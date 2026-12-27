/** The faces and hands of the clock, as SVG paths around his middle. `drawing.ts` has the rest of him. */

export type Mood =
  | 'awake'
  | 'asleep'
  | 'startled'
  | 'oneEyeOpen'
  | 'winking'
  | 'giggling'
  // For when nothing is set. The first four are awake, winking, giggling and startled, but sad.
  | 'upset'
  | 'brave'
  | 'sobbing'
  | 'dismayed'
  | 'hopeful'
  | 'pleading';

export interface EyeAt {
  x: number;
  /** Where the pupil is, from the middle of the eye */
  dx?: number;
  dy?: number;
}

export interface Face {
  eyes: EyeAt[];
  /** Eyebrows, closed eyes and closed mouths */
  lines: { d: string; width: number }[];
  /** An open mouth */
  mouth?: string;
  /** Whether he is seen double, with his shifted copies */
  isDouble?: boolean;
  /** Whether his pupils move when he looks around in the app */
  looksAround?: boolean;
}

export const FACE_LINE = '#3F2831';
/** Their inner ends are up, which alone makes any face sad */
const SAD_BROWS = { d: 'M-160-134Q-108-150-56-190M160-134Q108-150 56-190', width: 24 };
const ROUND_MOUTH = 'M-60 146A60 60 0 1 1 60 146A60 60 0 1 1-60 146Z';
export const EYE = { y: -38, radius: 84, pupil: 38, dy: -14 };

export const FACES: Record<Mood, Face> = {
  awake: {
    eyes: [{ x: -98 }, { x: 98 }],
    lines: [
      { d: 'M-150-148Q-98-176-52-150M150-148Q98-176 52-150', width: 24 },
      { d: 'M-70 118Q0 186 70 118', width: 22 },
    ],
    looksAround: true,
  },
  winking: {
    eyes: [{ x: -98 }],
    lines: [
      { d: 'M38-28Q98-84 158-28', width: 24 },
      { d: 'M-150-148Q-98-176-52-150M52-128Q104-140 150-118', width: 24 },
      { d: 'M-80 112Q10 196 90 104', width: 22 },
    ],
  },
  giggling: {
    eyes: [],
    lines: [
      { d: 'M-158-28Q-98-84-38-28M38-28Q98-84 158-28', width: 24 },
      { d: 'M-150-152Q-98-182-52-154M150-152Q98-182 52-154', width: 24 },
    ],
    mouth: 'M-86 108Q0 128 86 108Q70 206 0 208Q-70 206-86 108Z',
  },
  asleep: {
    eyes: [],
    lines: [{ d: 'M-160-34Q-98 22-36-34M160-34Q98 22 36-34', width: 24 }],
    mouth: 'M-26 140A26 20 0 1 1 26 140A26 20 0 1 1-26 140Z',
  },
  startled: {
    eyes: [
      { x: -98, dx: 26, dy: 6 },
      { x: 98, dx: -26, dy: 6 },
    ],
    lines: [{ d: 'M-58-170Q-122-170-156-122M58-170Q122-170 156-122', width: 24 }],
    mouth: ROUND_MOUTH,
    isDouble: true,
  },
  oneEyeOpen: {
    eyes: [{ x: 98, dx: -14, dy: 8 }],
    lines: [
      { d: 'M-160-34Q-98 22-36-34M52-170Q112-176 150-128', width: 24 },
      { d: 'M-44 146H44', width: 22 },
    ],
  },
  upset: {
    eyes: [
      { x: -98, dy: 20 },
      { x: 98, dy: 20 },
    ],
    lines: [SAD_BROWS, { d: 'M-70 172Q0 104 70 172', width: 22 }],
    looksAround: true,
  },
  brave: {
    eyes: [{ x: -98 }],
    lines: [
      { d: 'M38-28Q98-84 158-28', width: 24 },
      { d: 'M-160-134Q-108-150-56-190M56-176Q108-138 160-124', width: 24 },
      { d: 'M-62 146Q14 176 74 124', width: 22 },
    ],
  },
  sobbing: {
    eyes: [],
    lines: [
      { d: 'M-160-34Q-98 22-36-34M160-34Q98 22 36-34', width: 24 },
      { d: 'M-160-118Q-108-134-56-174M160-118Q108-134 56-174', width: 24 },
    ],
    mouth: 'M-86 206Q0 186 86 206Q70 108 0 106Q-70 108-86 206Z',
  },
  dismayed: {
    eyes: [
      { x: -98, dx: 26, dy: 6 },
      { x: 98, dx: -26, dy: 6 },
    ],
    lines: [SAD_BROWS],
    mouth: ROUND_MOUTH,
    isDouble: true,
  },
  hopeful: {
    eyes: [{ x: -98 }, { x: 98 }],
    lines: [SAD_BROWS, { d: 'M-58 128Q0 172 58 128', width: 22 }],
  },
  pleading: {
    eyes: [
      { x: -98, dx: 16, dy: -32 },
      { x: 98, dx: -16, dy: -32 },
    ],
    lines: [
      { d: 'M-160-146Q-108-160-56-204M160-146Q108-160 56-204', width: 24 },
      { d: 'M-40 160Q0 128 40 160', width: 22 },
    ],
    looksAround: true,
  },
};

export const HANDS = {
  color: '#D93A34',
  minute: { length: 150, width: 22 },
  hour: { length: 96, width: 28 },
  /** What they turn around, from the outside in */
  cap: [
    { radius: 21, color: '#D93A34' },
    { radius: 8, color: '#FFE08A' },
  ],
};

/** Which way the hands point, in degrees from 12 */
export const handAngles = (hour: number, minute: number) => ({
  minute: minute * 6,
  hour: (hour % 12) * 30 + minute / 2,
});
