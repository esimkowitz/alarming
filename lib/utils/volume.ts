/** An alarm must always be audible */
export const MIN_VOLUME = 0.2;

/**
 * How loud to play a sound so that it matches the alarm on iOS, which squares the level because hearing
 * is not linear. Must stay the same as `RingSound.gain` in Swift.
 */
export const previewGain = (volume: number) => Math.min(1, Math.max(MIN_VOLUME, volume)) ** 2;
