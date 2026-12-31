/**
 * How the parts of a header move as it closes. A `share` is how far closed it is, from 0 to 1. All but
 * `shortForm` and `roomToClose` run on the UI thread, so they are worklets.
 */

/** Of the way to closed, when the clock has its small size and place */
const CLOCK_ARRIVES = 0.65;
/**
 * Of the way to closed, when the title has its small size, with a time's units down to a letter, and
 * its second line is right below its place on the first
 */
const TITLE_IS_SMALL = 0.55;
/** Of the way to closed, when the shadow starts to show */
const SHADOW_STARTS = 0.55;

export const mix = (from: number, to: number, share: number) => {
  'worklet';
  return from + (to - from) * share;
};

/** How far along the way from one point to another, from 0 to 1, starting and ending gently */
export const ease = (value: number, start: number, end: number) => {
  'worklet';
  const share = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return share * share * (3 - 2 * share);
};

/**
 * The path of a second line onto the first: how much of the way it has gone across, and how much of
 * the way up. It goes up only once it is below its place, and the first line has made room for it.
 */
export const joinPath = (share: number) => {
  'worklet';
  return { across: ease(share, 0, TITLE_IS_SMALL), up: ease(share, TITLE_IS_SMALL, 1) };
};

/** How far the title has shrunk, and the units of a time have been cut to a letter */
export const squeezeShare = (share: number) => {
  'worklet';
  return ease(share, 0, TITLE_IS_SMALL);
};

/**
 * The scale of a line too wide for its room. It grows back to full size as the line gets shorter.
 * Both widths are 0 until measured.
 */
export const fitted = (width: number, room: number, squeeze: number) => {
  'worklet';
  return room > 0 && width > room ? mix(room / width, 1, squeeze) : 1;
};

/** A count and its unit, with a no-break space between: "11 hours", "59 min" */
const WAIT = /^(\d+)(\u00a0)([dhm])(ays?|ours?|in)$/;

/** A line of a time, cut where it gets short: `space` and `rest` go, to leave "11h" */
export interface ShortLine {
  count: string;
  space: string;
  initial: string;
  rest: string;
}

/**
 * How a title of two lines gets short as they join, if it is a time. Null for one that keeps its
 * words.
 */
export function shortForm(title: string[]): ShortLine[] | null {
  const lines = title.map((line) => WAIT.exec(line));
  if (lines.length < 2 || !lines.every((line) => line !== null)) return null;
  return lines.map(([, count, space, initial, rest]) => ({ count, space, initial, rest }));
}

/** The clock shrinks ahead of the text, to be out of the second line's way */
export const clockShare = (share: number) => {
  'worklet';
  return ease(share, 0, CLOCK_ARRIVES);
};

/** How much of the shadow under the header shows */
export const shadowShare = (share: number) => {
  'worklet';
  return ease(share, SHADOW_STARTS, 1);
};

/**
 * The room to add at the end of a page that scrolls, but not far enough to close its header, which
 * would then stay partly open at the end. A page that fits gets none, as it has no need to scroll.
 * Both heights are 0 until measured.
 *
 * @param distance How far the page has to scroll to close the header
 */
export function roomToClose(content: number, viewport: number, distance: number): number {
  const scrolls = content - viewport;
  if (viewport === 0 || scrolls < 1 || scrolls >= distance) return 0;
  return Math.ceil(distance - scrolls);
}
