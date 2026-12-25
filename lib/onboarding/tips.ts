/** The parts of the editor that a new user is told about, from top to bottom */
export const TIPS = ['time', 'days', 'stop', 'volume', 'save'] as const;
export type Tip = (typeof TIPS)[number];

export const nextTip = (tip: Tip): Tip | null => TIPS[TIPS.indexOf(tip) + 1] ?? null;

interface TipWords {
  /** What it points at, for someone who can't see the arrow */
  about: string;
  title: string;
  text: string;
}

export function tipWords(
  tip: Tip,
  { isIos, hasTags, canSnooze }: { isIos: boolean; hasTags: boolean; canSnooze: boolean }
): TipWords {
  switch (tip) {
    case 'time':
      return {
        about: 'Time',
        title: 'When do you need to be up?',
        text: isIos ? 'Turn the wheel to set the time.' : 'Tap the time to change it.',
      };
    case 'days':
      return {
        about: 'Days',
        title: 'Which days?',
        text: 'Tap the days to repeat it on. With none, it rings once.',
      };
    case 'stop':
      return {
        about: 'To stop it, first',
        title: 'What gets you up?',
        text:
          'Pick something to do before it stops. You can try Math and Memory right away. ' +
          (hasTags
            ? 'Scan and Tap a tag need a code or tag at home.'
            : 'Scan needs a code at home.'),
      };
    case 'volume':
      return {
        about: 'Volume',
        title: 'How loud?',
        text: isIos
          ? '100% is your iPhone’s alarm volume. Open Sound to listen, and to test how loud it rings.' +
            (canSnooze ? ' While it rings, a volume button snoozes it.' : '')
          : '100% is your phone’s alarm volume. Open Sound to listen.',
      };
    case 'save':
      return {
        about: 'Save',
        title: 'Happy with it?',
        text: `${isIos ? 'The check' : 'Save'} saves your alarm. You can always change it later.`,
      };
  }
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Page {
  /** Of one half when side by side, or of the whole page */
  width: number;
  isWide: boolean;
  /** Between the bars, when it is not scrolled */
  top: number;
  bottom: number;
}

export interface TipPlace {
  left: number;
  top: number;
  width: number;
  /** `at` is the middle of the arrow, from the start of that side */
  arrow: { side: 'top' | 'left' | 'right'; at: number };
}

const MARGIN = 16;
/** Leaves room for the arrow */
const GAP = 14;
/** Closer to a corner, the arrow would stick out of its curve */
const ARROW_INSET = 30;

/** Below its part, or over the other half of a page that is side by side. */
export function placeTip(
  tip: Exclude<Tip, 'save'>,
  part: Box,
  height: number,
  page: Page
): TipPlace {
  if (!page.isWide) {
    // The wheel is right of the clock, and the rows have their names at the left
    const pointsAt = { time: part.width * 0.67, days: part.width * 0.23, stop: 60, volume: 36 };
    return {
      left: MARGIN,
      top: part.y + part.height + GAP,
      width: page.width - 2 * MARGIN,
      arrow: { side: 'top', at: Math.max(part.x + pointsAt[tip] - MARGIN, ARROW_INSET) },
    };
  }

  const isPartLeft = part.x < page.width;
  const middle = part.y + part.height / 2;
  const centered = Math.min(middle - height / 2, page.bottom - height);
  const top = Math.max(centered, page.top, middle - height + ARROW_INSET);
  return {
    left: isPartLeft ? page.width + GAP : MARGIN,
    top,
    width: page.width - GAP - MARGIN,
    arrow: { side: isPartLeft ? 'left' : 'right', at: middle - top },
  };
}

/** The middle of the button to save, from the right edge of the page */
const SAVE_BUTTON = 38;

/**
 * The button to save belongs to the system, so it can't be measured.
 *
 * @param page.top - Where the page starts, below any bar
 * @param page.buttonAt - The middle of the button, if it is in a column at the right
 */
export function placeSaveTip(
  height: number,
  page: { width: number; top: number; buttonAt?: number }
): TipPlace {
  const width = Math.min(page.width - 72, 360);

  if (page.buttonAt !== undefined) {
    const top = Math.max(page.buttonAt - height / 2, page.top);
    return {
      left: page.width - width - 8,
      top,
      width,
      arrow: { side: 'right', at: page.buttonAt - top },
    };
  }

  const left = page.width - width - MARGIN;
  return {
    left,
    top: page.top + MARGIN,
    width,
    arrow: { side: 'top', at: page.width - SAVE_BUTTON - left },
  };
}

/**
 * How far to scroll to see a part and its tip, moving the page no more than needed.
 *
 * @param both - From the top of the upper one to the bottom of the lower one, on the page
 * @param view - What the bars leave of the screen
 */
export function scrollFor(
  both: { top: number; bottom: number },
  view: { top: number; bottom: number },
  current: number
): number {
  const least = both.bottom - view.bottom;
  const most = both.top - view.top;
  return Math.max(0, least, Math.min(current, most));
}
