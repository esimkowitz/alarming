import { isWideWindow } from './Layout';

test.each([
  ['iPhone Duo, open', 707, 497],
  ['Pixel 10 Pro Fold, unfolded', 852, 883],
  ['the same, turned', 883, 852],
  ['4:3 foldable, unfolded', 1024, 768],
  ['iPad on its side', 1024, 768],
])('side by side: %s', (_, width, height) => {
  expect(isWideWindow({ width, height })).toBe(true);
});

test.each([
  ['iPhone 18 Pro', 402, 874],
  ['iPhone Duo, closed', 487, 708],
  ['Pixel 10 Pro Fold, folded', 443, 970],
  ['4:3 foldable, folded', 480, 768],
  ['iPad upright', 768, 1024],
  ['half of an unfolded Pixel 10 Pro Fold', 420, 883],
  ['a phone with the keyboard open in a split screen', 412, 480],
])('stacked: %s', (_, width, height) => {
  expect(isWideWindow({ width, height })).toBe(false);
});
