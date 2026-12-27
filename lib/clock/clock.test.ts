import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import Colors from '@/constants/Colors';
import { nextStir, reactionTo, shakeTurns, stirDelay } from './antics';
import { EYE, FACES, GHOST_OPACITY, handAngles } from './faces';

test('taps go through the faces in turn, and asleep he only peeks', () => {
  expect([0, 1, 2, 3].map((taps) => reactionTo(taps, true).mood)).toEqual([
    'winking',
    'giggling',
    'startled',
    'winking',
  ]);
  expect([0, 1].map((taps) => reactionTo(taps, false).mood)).toEqual(['oneEyeOpen', 'oneEyeOpen']);
});

test('a shake ends upright', () => {
  expect(shakeTurns(8)).toEqual([-8, 8, -4, 4, 0]);
});

test('he mostly looks around, and winks now and then', () => {
  expect(nextStir(() => 0)).toEqual({ wink: 450 });
  expect(nextStir(() => 0.99)).toHaveProperty('glance');
  expect(stirDelay(() => 0)).toBe(2500);
});

test('pupils stay inside the eyes', () => {
  const room = EYE.radius - EYE.pupil;
  for (const random of [0.25, 0.5, 0.75, 0.99]) {
    const stir = nextStir(() => random);
    if (!('glance' in stir)) throw new Error('Should look somewhere');
    expect(Math.hypot(stir.glance.x, stir.glance.y + EYE.dy)).toBeLessThanOrEqual(room + 5);
  }
  for (const { eyes } of Object.values(FACES)) {
    for (const { dx = 0, dy = EYE.dy } of eyes) expect(Math.hypot(dx, dy)).toBeLessThan(room);
  }
});

test('the hands show the time', () => {
  expect(handAngles(7, 0)).toEqual({ minute: 0, hour: 210 });
  expect(handAngles(15, 30)).toEqual({ minute: 180, hour: 105 });
  expect(handAngles(0, 0)).toEqual({ minute: 0, hour: 0 });
});

describe('the shifted copies', () => {
  const read = (path: string) => readFileSync(join(__dirname, '../..', path), 'utf-8');

  test('are as strong in the drawing of the clock', () => {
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
