import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { FACES, type Mood } from '../../lib/clock/faces';
import { Clock } from './clocks';
import { withClocks } from './drawing';

const animate = vi.fn();

function clock(mood: Mood) {
  document.body.innerHTML = withClocks(`<!-- clock: ${mood} 9 lively: A clock -->`);
  // happy-dom can't animate
  Element.prototype.animate = animate;
  const made = new Clock(document.querySelector('svg')!);
  vi.spyOn(made.svg, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 9 } as DOMRect);
  made.answerTaps();
  return made;
}

const tap = () => document.querySelector('svg')!.dispatchEvent(new MouseEvent('click'));
const paths = () =>
  [...document.querySelectorAll('.face path')].map((path) => path.getAttribute('d'));
const faceOf = (mood: Mood) => {
  const { lines, mouth } = FACES[mood];
  return [...lines.map(({ d }) => d), ...(mouth ? [mouth] : [])];
};
const isDouble = () => document.querySelector<SVGElement>('.ghosts')!.style.display !== 'none';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  animate.mockClear();
});

test('is drawn with a face, and says what he is', () => {
  clock('startled');
  const svg = document.querySelector('svg')!;
  expect(svg.getAttribute('aria-label')).toBe('A clock');
  expect(svg.getAttribute('class')).toBe('clock lively');
  expect(paths()).toEqual(faceOf('startled'));
  expect(isDouble()).toBe(true);
});

test('without words he is hidden from screen readers', () => {
  expect(withClocks('<!-- clock: asleep 9 -->')).toMatch(
    /^<svg [^>]*class="clock" [^>]*aria-hidden/
  );
});

test('refuses a face he does not have', () => {
  expect(() => withClocks('<!-- clock: bored 9 -->')).toThrow('bored');
});

test('each clock has paints of its own, and uses only those', () => {
  const svg = withClocks('<!-- clock: asleep 9 --><!-- clock: startled 9 -->');
  const ids = [...svg.matchAll(/ id="(.+?)"/g)].map(([, id]) => id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [, id] of svg.matchAll(/url\(#(.+?)\)/g)) expect(ids).toContain(id);
});

test('the hands show the time', () => {
  clock('startled').setTime(new Date(2026, 0, 1, 15, 30));
  const turns = ['minute', 'hour'].map(
    (name) => document.querySelector<SVGElement>(`.${name}`)!.style.transform
  );
  // The hour hand came from 7, and went back the shorter way
  expect(turns).toEqual(['rotate(-180deg)', 'rotate(105deg)']);
});

test('a tap changes his face and shakes him, and then he has his usual one', () => {
  const { svg } = clock('oneEyeOpen');
  tap();
  expect(paths()).toEqual(faceOf('winking'));
  expect(isDouble()).toBe(false);
  expect(animate.mock.contexts).toEqual([svg]);
  expect(animate.mock.calls[0][0].at(-1)).toMatchObject({ transform: 'rotate(0deg)', offset: 1 });

  tap();
  tap();
  expect(paths()).toEqual(faceOf('startled'));
  expect(isDouble()).toBe(true);
  vi.advanceTimersByTime(1100);
  expect(paths()).toEqual(faceOf('oneEyeOpen'));
  expect(isDouble()).toBe(false);
});

test('stays as drawn on his own, however long he waits', () => {
  clock('oneEyeOpen');
  vi.advanceTimersByTime(60_000);
  expect(animate).not.toHaveBeenCalled();
  expect(paths()).toEqual(faceOf('oneEyeOpen'));
  expect(isDouble()).toBe(false);
});

test('a button beside a clock taps him', async () => {
  document.body.innerHTML = withClocks(
    '<div><!-- clock: oneEyeOpen 9 lively --><button data-taps></button></div>'
  );
  Element.prototype.animate = animate;
  vi.resetModules();
  await import('./clocks');
  document.querySelector('button')!.click();
  expect(paths()).toEqual(faceOf('winking'));
});

test('the logo and the clocks in the phone stay at seven, and those in the phone answer a tap', async () => {
  document.body.innerHTML = withClocks(
    '<div class="phone"><!-- clock: startled 9 lively --></div><!-- clock: awake 9 --><a class="brand"><!-- clock: startled 9 --></a>'
  );
  Element.prototype.animate = animate;
  vi.setSystemTime(new Date(2026, 0, 1, 15, 30));
  vi.resetModules();
  await import('./clocks');
  vi.advanceTimersByTime(100);
  const turns = [...document.querySelectorAll<SVGElement>('.minute')].map(
    ({ style }) => style.transform
  );
  expect(turns).toEqual(['rotate(0deg)', 'rotate(-180deg)', 'rotate(0deg)']);
  tap();
  expect(paths()).toEqual(['winking', 'awake', 'startled'].flatMap((mood) => faceOf(mood as Mood)));
});
