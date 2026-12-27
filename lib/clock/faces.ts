/**
 * The faces and hands of the clock, as SVG paths around his middle. The app and the website both draw
 * him from these, so nothing here may need React or anything else of the app.
 */

export type Mood = 'awake' | 'asleep' | 'startled' | 'oneEyeOpen' | 'winking' | 'giggling';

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
}

/**
 * How strong his two shifted copies are, and those of a text seen double. Each shows through the
 * other where they cross. The drawing in `clock.svg` and the website's styles repeat it.
 */
export const GHOST_OPACITY = 0.75;

export const FACE_LINE = '#3F2831';
export const EYE = { y: -38, radius: 84, pupil: 38, dy: -14 };

export const FACES: Record<Mood, Face> = {
  awake: {
    eyes: [{ x: -98 }, { x: 98 }],
    lines: [
      { d: 'M-150-148Q-98-176-52-150M150-148Q98-176 52-150', width: 24 },
      { d: 'M-70 118Q0 186 70 118', width: 22 },
    ],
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
    mouth: 'M-60 146A60 60 0 1 1 60 146A60 60 0 1 1-60 146Z',
  },
  oneEyeOpen: {
    eyes: [{ x: 98, dx: -14, dy: 8 }],
    lines: [
      { d: 'M-160-34Q-98 22-36-34M52-170Q112-176 150-128', width: 24 },
      { d: 'M-44 146H44', width: 22 },
    ],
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
  turnMs: 600,
};

/** Which way the hands point, in degrees from 12 */
export const handAngles = (hour: number, minute: number) => ({
  minute: minute * 6,
  hour: (hour % 12) * 30 + minute / 2,
});
