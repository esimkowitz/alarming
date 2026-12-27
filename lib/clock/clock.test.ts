import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import Colors from '@/constants/Colors';
import { createAntics, type Step, TEMPERS } from './antics';
import { GHOST_OPACITY } from './drawing';
import { EYE, FACES, handAngles, type Mood } from './faces';

/** A clock that only remembers what he was told to do */
function clock(temper?: keyof typeof TEMPERS) {
  const body = {
    makeFace: jest.fn(),
    tilt: jest.fn<void, [Step[]]>(),
    look: jest.fn<void, [{ x: number; y: number }, Step[]]>(),
  };
  return { body, antics: createAntics(body, temper) };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('taps go through the faces in turn, and asleep he only peeks', () => {
  const { body, antics } = clock();
  const faces = [true, true, true, true, false, false].map((isAwake) => {
    antics.poke(isAwake);
    return body.makeFace.mock.lastCall[0];
  });
  expect(faces).toEqual(['winking', 'giggling', 'startled', 'winking', 'oneEyeOpen', 'oneEyeOpen']);
});

test('a face lasts from the last tap, and then he has his usual one', () => {
  const { body, antics } = clock();
  antics.poke(true);
  jest.advanceTimersByTime(600);
  antics.poke(true);
  jest.advanceTimersByTime(899);
  expect(body.makeFace.mock.lastCall).toEqual(['giggling']);
  jest.advanceTimersByTime(1);
  expect(body.makeFace.mock.lastCall).toEqual([null]);
});

test('a shake and a glance end where they began', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  const { body, antics } = clock();
  antics.live();
  jest.advanceTimersByTime(4500);
  antics.poke(true);
  expect(body.look.mock.lastCall![1].at(-1)!.to).toBe(0);
  expect(body.tilt.mock.lastCall![0].at(-1)!.to).toBe(0);
});

test('he stirs now and then while he may, but not in the middle of a face', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  const { body, antics } = clock();
  let mayStir = false;
  const stop = antics.live(() => mayStir);
  jest.advanceTimersByTime(4500);
  expect(body.look).not.toHaveBeenCalled();
  mayStir = true;
  jest.advanceTimersByTime(4400);
  antics.poke(true);
  jest.advanceTimersByTime(100);
  expect(body.look).not.toHaveBeenCalled();
  jest.advanceTimersByTime(4500);
  expect(body.look).toHaveBeenCalledTimes(1);
  stop();
  jest.advanceTimersByTime(60_000);
  expect(body.look).toHaveBeenCalledTimes(1);
});

test('leaving stops the face, and he can stir again later', () => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  const { body, antics } = clock();
  antics.poke(true);
  antics.leave();
  jest.advanceTimersByTime(5000);
  expect(body.makeFace).toHaveBeenCalledTimes(1);
  antics.live();
  jest.advanceTimersByTime(4500);
  expect(body.look).toHaveBeenCalledTimes(1);
});

test('upset, he has faces of his own, and looks around only as he pleads', () => {
  const { body, antics } = clock('upset');
  const faces = Array.from({ length: 4 }, () => {
    antics.poke(true);
    return [body.makeFace.mock.lastCall[0], body.look.mock.calls.length];
  });
  expect(faces).toEqual([
    ['sobbing', 0],
    ['dismayed', 0],
    ['pleading', 1],
    ['hopeful', 1],
  ]);
});

test('upset, he never looks aside on his own', () => {
  expect(TEMPERS.upset.glances.map(({ x }) => x)).toEqual([0, 0]);
});

test('a face lasts until he has looked back', () => {
  for (const { reactions } of Object.values(TEMPERS)) {
    reactions.forEach((reaction, index) => {
      if (!('look' in reaction)) return;
      expect(FACES[reaction.mood].looksAround).toBe(true);
      const { body, antics } = clock('upset');
      for (let taps = 0; taps <= index; taps++) antics.poke(true);
      const steps = body.look.mock.lastCall![1];
      expect(steps.reduce((sum, { ms }) => sum + ms, 0)).toBeLessThan(reaction.ms);
    });
  }
});

describe('pupils stay inside the eyes', () => {
  /** They may go a little over the edge, which nobody can see */
  const room = EYE.radius - EYE.pupil + 5;
  const farthest = (mood: Mood, by = { x: 0, y: 0 }) =>
    Math.max(
      0,
      ...FACES[mood].eyes.map(({ dx = 0, dy = EYE.dy }) => Math.hypot(dx + by.x, dy + by.y))
    );

  test.each(Object.keys(FACES) as Mood[])('%s', (mood) => {
    expect(farthest(mood)).toBeLessThanOrEqual(room);
  });

  test.each([
    ['cheerful', 'awake'],
    ['upset', 'upset'],
  ] as const)('looking around while %s', (temper, mood) => {
    for (const glance of TEMPERS[temper].glances) {
      expect(farthest(mood, glance)).toBeLessThanOrEqual(room);
    }
    for (const reaction of TEMPERS[temper].reactions) {
      if ('look' in reaction) {
        expect(farthest(reaction.mood, reaction.look)).toBeLessThanOrEqual(room);
      }
    }
  });
});

test('the hands show the time', () => {
  expect(handAngles(7, 0)).toEqual({ minute: 0, hour: 210 });
  expect(handAngles(15, 30)).toEqual({ minute: 180, hour: 105 });
  expect(handAngles(0, 0)).toEqual({ minute: 0, hour: 0 });
});

describe('the shifted copies', () => {
  const read = (path: string) => readFileSync(join(__dirname, '../..', path), 'utf-8');

  test('are as strong in the app icon', () => {
    const [, ghosts] = read('assets/images/icon-source/clock.svg').split('<g id="ghosts">');
    const strengths = [...ghosts.matchAll(/rotate\(-?5\)" opacity="(.+?)"/g)].map(
      ([, value]) => +value
    );
    expect(strengths).toEqual([GHOST_OPACITY, GHOST_OPACITY]);
  });

  test('have the same colors on the website', () => {
    const css = read('site/src/style.css');
    const toCss = (hex: string) => {
      const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
      return `rgb(${channels.join(' ')} / ${GHOST_OPACITY * 100}%)`;
    };
    // The dark ones come second, and only where they differ
    const valuesOf = (name: string) =>
      [...css.matchAll(new RegExp(`--${name}: (.+);`, 'g'))].map(([, value]) => value);

    (['light', 'dark'] as const).forEach((scheme, index) => {
      const site = ['ghost-left', 'ghost-right'].map(
        (name) => valuesOf(name)[index] ?? valuesOf(name)[0]
      );
      expect(site).toEqual(Colors[scheme].wake.ghosts.map(toCss));
    });
  });
});
