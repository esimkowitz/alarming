/**
 * How the parts of a header move as it closes. A `share` is how far closed it is, from 0 to 1. All of
 * these run on the UI thread, so they are worklets.
 */

/** Of the way to closed, when the clock has its small size and place */
const CLOCK_ARRIVES = 0.65;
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
 * The path of a second line onto the first, in one curve: how much of the way it has gone across, and
 * how much of the way up. It goes across early and up late, so that it is past the first line before
 * it reaches it.
 */
export const swoop = (share: number) => {
  'worklet';
  const along = Math.min(1, Math.max(0, share));
  return { across: 1 - (1 - along) ** 3, up: along ** 3 };
};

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
