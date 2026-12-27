import type { ChallengeType } from '@/lib/types';

/** Taken from the app icon. Dark mode is its own design, not an inverted copy. */

const INK = '#2E1D26';
const GOLD = '#FFBE33';

export type ColorSchemeName = 'light' | 'dark';

/** An alarm's band in the list, by the time of day it rings. */
type Band = 'dawn' | 'morning' | 'day' | 'evening';

const light = {
  text: INK,
  background: '#A6E6E0',
  tint: '#A81E3C',
  secondaryText: '#17414A',
  separator: '#8CCFCB',
  destructive: '#A81E3C',

  bands: {
    dawn: { background: '#125461', text: '#FFFFFF' },
    morning: { background: '#4DB5C4', text: INK },
    day: { background: '#FFD36B', text: INK },
    evening: { background: '#F28A6A', text: INK },
  } satisfies Record<Band, { background: string; text: string }>,
  /** The band of an alarm that is off. Not the page's own color, or the clock above seems cut off. */
  bandOff: { background: '#C6F1ED', text: '#17414A' },

  /** The same where a challenge is chosen and in the editor */
  challenges: {
    math: { background: '#125461', text: '#FFFFFF' },
    qr: { background: '#FFD36B', text: INK },
    memory: { background: '#4DB5C4', text: INK },
    nfc: { background: '#F28A6A', text: INK },
    typing: { background: '#7CCFD0', text: INK },
    maze: { background: '#F6B7A6', text: INK },
  } satisfies Record<ChallengeType, { background: string; text: string }>,
  /** Codes and tags take turns in their list */
  codes: [
    { background: '#FFD36B', text: INK },
    { background: '#4DB5C4', text: INK },
    { background: '#125461', text: '#FFFFFF' },
  ],
  /** The sound chosen in the list */
  chosen: { background: '#FFD36B', text: INK },
  /** Marks and slider tracks that are not filled */
  unfilled: '#5E8D92',
  /** Under a closed header, so that what is cut off there is seen to be behind it */
  headerShadow: '0 6px 16px rgba(46, 29, 38, 0.26)',

  /** The bar with the tabs on Android. On iPhone it is glass and takes its color from the page. */
  androidTabs: {
    background: '#C9EFEA',
    text: '#3B4A4D',
    selected: INK,
    /** The pill behind the symbol of the open tab */
    indicator: '#FFD36B',
  },

  /** Over the editor, for a new user */
  tip: { background: INK, text: '#FFFFFF', button: GOLD, buttonText: INK },

  /** Ringing, challenges and the wake-up check */
  wake: {
    text: INK,
    /** The background cools from ringing to awake as a challenge is solved */
    steps: [GOLD, '#FFD36B', '#C9E3A8', '#A6E6E0'],
    check: '#FFD36B',
    button: INK,
    buttonText: '#FFFFFF',
    /** The shifted copies of a text, left and right. They are drawn see-through: `GHOST_OPACITY`. */
    ghosts: ['#EE4438', '#1E93A5'],
    /** Number keys, over any of the steps */
    key: 'rgba(255, 255, 255, 0.45)',
    /** Memory cards face down, and found. Open ones are white. */
    cards: { down: '#E8891E', found: '#FFFFFF' },
  },
};

const dark: typeof light = {
  text: '#E3F6F3',
  background: '#0B2A33',
  tint: '#FF9B8A',
  secondaryText: '#A9CDD1',
  separator: '#1F4A55',
  destructive: '#FF9B8A',

  bands: {
    dawn: { background: '#0F3B47', text: '#E3F6F3' },
    morning: { background: '#1C6070', text: '#FFFFFF' },
    day: { background: '#85580F', text: '#FFF1CC' },
    evening: { background: '#8A3B2A', text: '#FFFFFF' },
  },
  bandOff: { background: '#14363F', text: '#A9CDD1' },

  challenges: {
    math: { background: '#1C6070', text: '#FFFFFF' },
    qr: { background: '#85580F', text: '#FFF1CC' },
    memory: { background: '#287080', text: '#FFFFFF' },
    nfc: { background: '#8A3B2A', text: '#FFFFFF' },
    typing: { background: '#17505B', text: '#FFFFFF' },
    maze: { background: '#6E3040', text: '#FFFFFF' },
  },
  codes: [
    { background: '#85580F', text: '#FFF1CC' },
    { background: '#287080', text: '#FFFFFF' },
    { background: '#0F3B47', text: '#E3F6F3' },
  ],
  chosen: { background: '#85580F', text: '#FFF1CC' },
  unfilled: '#7FB0B6',
  // A shadow barely shows on a dark page, so a fine light line marks the edge too
  headerShadow: '0 8px 18px rgba(0, 0, 0, 0.6), 0 1px 0 rgba(227, 246, 243, 0.16)',

  androidTabs: {
    background: '#12333D',
    text: '#CFE4E4',
    selected: '#FFD9D1',
    indicator: '#6B2A22',
  },

  tip: { background: '#FFD36B', text: INK, button: INK, buttonText: '#FFFFFF' },

  wake: {
    text: '#FFD98A',
    steps: ['#3D1022', '#33182E', '#1E2333', '#0B2A33'],
    check: '#17505B',
    button: GOLD,
    buttonText: INK,
    ghosts: ['#EE4438', '#2FA5B8'],
    key: 'rgba(255, 255, 255, 0.13)',
    cards: { down: '#7A2A3C', found: GOLD },
  },
};

/** The same in both modes. White words need the deep red, and symbols can be on the lighter one. */
export const Brand = { ink: INK, gold: GOLD, red: '#EE4438', deepRed: '#A81E3C' };

/** The camera's screen is dark in both modes, so that the picture stands out. */
export const Scanner = { background: '#10343D', text: '#FFFFFF', camera: '#1F5662' };

/** Lighter the later in the morning, like the sky. */
export function bandFor(hour: number, minute: number): Band {
  const time = hour + minute / 60;
  if (time < 6.5 || time >= 21) return 'dawn';
  if (time < 9) return 'morning';
  return time < 16 ? 'day' : 'evening';
}

export default { light, dark };
