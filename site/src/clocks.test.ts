import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { FACES, type Mood } from '../../lib/clock/faces';
import { Clock } from './clocks';

const read = (file: string) => readFileSync(resolve(import.meta.dirname, file), 'utf-8');

function clock(mood: Mood) {
  document.body.innerHTML = `<img class="clock lively" data-mood="${mood}" alt="A clock" width="9" height="9">`;
  const made = new Clock(document.querySelector('img')!, 0);
  // happy-dom can't animate
  made.svg.animate = vi.fn();
  made.comeAlive();
  return made;
}

const tap = () => document.querySelector('svg')!.dispatchEvent(new MouseEvent('click'));
const paths = () =>
  [...document.querySelectorAll('#clock0-face path')].map((path) => path.getAttribute('d'));
const faceOf = (mood: Mood) => {
  const { lines, mouth } = FACES[mood];
  return [...lines.map(({ d }) => d), ...(mouth ? [mouth] : [])];
};
const isDouble = () =>
  document.querySelector<SVGElement>('#clock0-ghosts')!.style.display !== 'none';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('takes the place of the picture, and says the same', () => {
  clock('startled');
  expect(document.querySelector('img')).toBeNull();
  const svg = document.querySelector('svg')!;
  expect(svg.getAttribute('aria-label')).toBe('A clock');
  expect(svg.getAttribute('class')).toBe('clock lively');
  expect(paths()).toEqual(faceOf('startled'));
});

test('the hands show the time', () => {
  clock('startled').setTime(new Date(2026, 0, 1, 15, 30));
  const turns = [...document.querySelectorAll<SVGElement>('#clock0-hands path')].map(
    (hand) => hand.style.transform
  );
  // The hour hand came from 7, and went back the shorter way
  expect(turns).toEqual(['rotate(-180deg)', 'rotate(105deg)']);
});

test('taps go through his faces, and he goes back to his usual one', () => {
  clock('oneEyeOpen');
  expect(isDouble()).toBe(false);
  for (const mood of ['winking', 'giggling', 'startled'] as const) {
    tap();
    expect(paths()).toEqual(faceOf(mood));
    expect(isDouble()).toBe(mood === 'startled');
  }
  vi.advanceTimersByTime(1100);
  expect(paths()).toEqual(faceOf('oneEyeOpen'));
});

test('asleep, he only peeks', () => {
  clock('asleep');
  tap();
  expect(paths()).toEqual(faceOf('oneEyeOpen'));
  vi.advanceTimersByTime(1500);
  expect(paths()).toEqual(faceOf('asleep'));
});

test('looks around, but not in the middle of a face he makes', () => {
  // Always the first glance, to the left, and as soon as he may
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.25);
  const { svg } = clock('oneEyeOpen');
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 9 } as DOMRect);
  const pupil = () =>
    [...svg.querySelectorAll<SVGElement>('#clock0-face circle')].at(-1)!.style.transform;
  const usual = pupil();

  vi.advanceTimersByTime(2500);
  expect(pupil()).not.toBe(usual);
  vi.advanceTimersByTime(1100);
  expect(pupil()).toBe(usual);

  // The next one comes 3.5 seconds after the first
  vi.advanceTimersByTime(2300);
  tap();
  const winking = pupil();
  vi.advanceTimersByTime(200);
  expect(pupil()).toBe(winking);
});

test('every clock on a page has a mood', () => {
  for (const page of ['../index.html', '../404.html', 'parts/header.html']) {
    const document = new DOMParser().parseFromString(read(page), 'text/html');
    for (const image of document.querySelectorAll<HTMLImageElement>('img[src*="clock"]')) {
      expect(image.classList).toContain('clock');
      expect(FACES).toHaveProperty(image.dataset.mood!);
    }
  }
});

test('is the clock of the app icon', () => {
  expect(read('images/clock.svg')).toBe(read('../../assets/images/icon-source/clock.svg'));
});
