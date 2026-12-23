/**
 * Turns to an angle the shortest way round, in degrees. The result can be below 0 or above 360, so
 * that an animation passes 12 o'clock instead of going back.
 */
export function turnTo(from: number, to: number): number {
  const difference = (((to - from) % 360) + 540) % 360;
  return from + difference - 180;
}
