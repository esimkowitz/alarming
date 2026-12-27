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
  made.comeAlive();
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

test('looks around with every pupil, from where it is', () => {
  // As soon as he may, and always the second glance, to the right
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.25);
  clock('startled');
  vi.advanceTimersByTime(2500);
  expect(animate.mock.contexts).toEqual([...document.querySelectorAll('.pupil')]);
  // One is right of the middle of its eye and the other left, and both end up as far to the right
  const farthest = animate.mock.calls.map(([frames]) => frames[1].transform);
  expect(farthest).toEqual(['translate(10px, -20px)', 'translate(62px, -20px)']);
});
