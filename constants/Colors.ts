/** Taken from the app icon. Dark mode is its own design, not an inverted copy. */

const INK = '#2E1D26';
const GOLD = '#FFBE33';

export type ColorSchemeName = 'light' | 'dark';

/** An alarm's band in the list, by the time of day it rings. */
export type Band = 'dawn' | 'morning' | 'day' | 'evening';

const light = {
  text: INK,
  background: '#A6E6E0',
  tint: '#A81E3C',
  secondaryText: '#17414A',
  separator: '#8CCFCB',
  destructive: '#A81E3C',
  card: '#C6F1ED',

  bands: {
    dawn: { background: '#125461', text: '#FFFFFF' },
    morning: { background: '#4DB5C4', text: INK },
    day: { background: '#FFD36B', text: INK },
    evening: { background: '#F28A6A', text: INK },
  } satisfies Record<Band, { background: string; text: string }>,

  /** Challenge tiles in the editor, in order */
  tiles: [
    { background: '#125461', text: '#FFFFFF' },
    { background: '#FFD36B', text: INK },
    { background: '#F28A6A', text: INK },
  ],
  /** The sound chosen in the list */
  chosen: { background: '#FFD36B', text: INK },
  /** Marks and slider tracks that are not filled */
  unfilled: '#5E8D92',

  /** Ringing, challenges and the wake-up check */
  wake: {
    text: INK,
    /** The background cools from ringing to awake as a challenge is solved */
    steps: [GOLD, '#FFD36B', '#C9E3A8', '#A6E6E0'],
    check: '#FFD36B',
    button: INK,
    buttonText: '#FFFFFF',
    ghosts: ['#EE4438', '#1E93A5'],
  },
};

const dark: typeof light = {
  text: '#E3F6F3',
  background: '#0B2A33',
  tint: '#FF9B8A',
  secondaryText: '#A9CDD1',
  separator: '#1F4A55',
  destructive: '#FF9B8A',
  card: '#0F3B47',

  bands: {
    dawn: { background: '#0F3B47', text: '#E3F6F3' },
    morning: { background: '#1C6070', text: '#FFFFFF' },
    day: { background: '#85580F', text: '#FFF1CC' },
    evening: { background: '#8A3B2A', text: '#FFFFFF' },
  },

  tiles: [
    { background: '#1C6070', text: '#FFFFFF' },
    { background: '#85580F', text: '#FFF1CC' },
    { background: '#8A3B2A', text: '#FFFFFF' },
  ],
  chosen: { background: '#85580F', text: '#FFF1CC' },
  unfilled: '#7FB0B6',

  wake: {
    text: '#FFD98A',
    steps: ['#3D1022', '#33182E', '#1E2333', '#0B2A33'],
    check: '#17505B',
    button: GOLD,
    buttonText: INK,
    ghosts: ['#EE4438', '#2FA5B8'],
  },
};

/** The same in both modes. White words need the deep red, and symbols can be on the lighter one. */
export const Brand = { ink: INK, gold: GOLD, red: '#EE4438', deepRed: '#A81E3C' };

/** Lighter the later in the morning, like the sky. */
export function bandFor(hour: number, minute: number): Band {
  const time = hour + minute / 60;
  if (time < 6.5 || time >= 21) return 'dawn';
  if (time < 9) return 'morning';
  return time < 16 ? 'day' : 'evening';
}

export default { light, dark };
