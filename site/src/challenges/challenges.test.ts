import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { LOOK_MS } from '../../../lib/challenges/memory';
import { withParts } from '../../parts';
import { TURN_MS } from './memory';

const HOME = withParts(
  readFileSync(resolve(import.meta.dirname, '../../index.html'), 'utf-8'),
  'index.html'
);

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const text = (selector: string) => find(selector).textContent;

beforeEach(async () => {
  vi.useFakeTimers();
  // happy-dom can't animate, or hold on to a pointer
  Element.prototype.animate = vi.fn();
  Element.prototype.setPointerCapture = vi.fn();
  // Only the first screen of the real page, so that nothing else is loaded
  const page = new DOMParser().parseFromString(HOME, 'text/html');
  document.body.innerHTML = page.querySelector('.hero')!.outerHTML;
  vi.resetModules();
  await import('./index');
});
afterEach(() => vi.useRealTimers());

test('every way to prove it has a screen', () => {
  const ways = all('.ways input').map((input) => (input as HTMLInputElement).value);
  expect(ways).toHaveLength(6);
  for (const way of ways) expect(all(`.hero .${way}-screen`)).toHaveLength(1);
});

test('a mouse brings the keyboard to the challenge, and the arrow keys stay with the ways', () => {
  const row = find('.ways .maze');
  row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
  find('.ways [value="maze"]').click();
  expect(document.activeElement).toBe(find('.board'));

  const radio = find('.ways [value="typing"]');
  radio.focus();
  radio.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowUp' }));
  radio.click();
  expect(document.activeElement).toBe(radio);
});

describe('math', () => {
  const press = (...keys: string[]) => {
    for (const key of keys) find(`.keys [value="${key}"]`).click();
  };
  const solve = () => {
    const [a, b] = text('.question')!.split(' + ').map(Number);
    press(...String(a + b), 'check');
  };

  test('a right answer moves on, sharpens and cools', () => {
    press('2', '5');
    expect(text('.answer')).toBe('25');
    press('check');
    expect(text('.math-screen .to-go')).toBe('Two to go');
    expect(text('.question')).not.toBe('17 + 8');
    expect(text('.answer')).toBe('');
    const { style } = find('.math-screen');
    expect(Number(style.getPropertyValue('--left'))).toBeCloseTo(2 / 3);
    expect(style.getPropertyValue('--now')).toContain('var(--wake-2) 0%, var(--wake-1)');
  });

  test('a wrong answer stays on the same sum and says so', () => {
    press('9', 'check');
    expect(text('.question')).toBe('17 + 8');
    expect(text('.answer')).toBe('');
    expect(text('.math-screen .hint')).toBe('Not quite. Have another look.');
  });

  test('delete takes back a digit, and an answer has at most three', () => {
    press('1', '2', '3', '4', 'delete');
    expect(text('.answer')).toBe('12');
  });

  test('also takes the keys of a real keyboard', () => {
    for (const key of ['2', '6', 'Backspace', '5', 'Enter']) {
      find('.keys').dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    expect(text('.math-screen .to-go')).toBe('Two to go');
  });

  test('three right answers get you up, and then it can start over', () => {
    const again = find('.math-screen .again');
    expect(again.hidden).toBe(true);
    for (let sum = 0; sum < 3; sum++) solve();
    expect(text('.answer')).toBe('Up!');
    press('4');
    expect(text('.answer')).toBe('Up!');
    expect(again.hidden).toBe(false);
    again.click();
    expect(again.hidden).toBe(true);
    expect(text('.math-screen .to-go')).toBe('Three to go');
    solve();
    expect(text('.math-screen .to-go')).toBe('Two to go');
  });
});

describe('memory', () => {
  const cards = () => all('.cards button');
  const pictureOf = (card: HTMLElement) => card.querySelector('path')?.getAttribute('d');
  const areUp = () => cards().filter((card) => card.classList.contains('up'));

  test('a picture is only in the page while its card is up', () => {
    expect(cards()).toHaveLength(12);
    expect(all('.cards path')).toEqual([]);
    expect(cards()[4].getAttribute('aria-label')).toBe('Card 5, face down');
    cards()[4].click();
    expect(areUp()).toEqual([cards()[4]]);
    expect(all('.cards path')).toHaveLength(1);
    expect(cards()[4].getAttribute('aria-label')).toMatch(/^Card 5, (?!face down)/);
  });

  test('can be won', () => {
    // Open every card with the first that is left, until its pair is found
    while (find('.memory-screen .again').hidden) {
      const [first, ...others] = cards().filter((card) => !card.classList.contains('found'));
      for (const other of others) {
        first.click();
        other.click();
        if (first.classList.contains('found')) break;
        expect(areUp().filter((card) => !card.classList.contains('found'))).toHaveLength(2);
        vi.advanceTimersByTime(LOOK_MS);
        // Still there while it turns back over
        expect(pictureOf(first)).toBeDefined();
        vi.advanceTimersByTime(TURN_MS);
        expect(pictureOf(first)).toBeUndefined();
      }
      expect(first.classList.contains('found')).toBe(true);
    }
    expect(text('.memory-screen .title')).toBe('All found');
    expect(text('.memory-screen .to-go')).toBe('Done');
  });
});

describe('typing', () => {
  const field = () => find<HTMLInputElement>('.field');
  const enter = (value: string) => {
    field().value = value;
    field().dispatchEvent(new Event('input'));
  };
  const type = (letters: string) => {
    for (const letter of letters) enter(field().value + letter);
  };

  test('shows what is typed, and refuses a wrong letter', () => {
    type('I am');
    expect([text('.typed'), text('.next')]).toEqual(['I am', ' ']);
    type('x');
    expect(field().value).toBe('I am');
    expect(text('.typing-screen .hint')).toBe('Not quite. Check the next letter.');
  });

  test('nothing can be pasted', () => {
    enter('I am out of bed');
    expect(field().value).toBe('');
    expect(text('.typing-screen .hint')).toBe('One letter at a time.');
  });

  test('is done with the last letter, with the apostrophe of any keyboard', () => {
    type("I am out of bed and I'm staying out of it.");
    expect(text('.typing-screen .to-go')).toBe('Done');
    expect(find('.typing-screen').style.getPropertyValue('--left')).toBe('0');
    type('x');
    expect(text('.typed')).toBe('I am out of bed and I’m staying out of it.');
  });
});

describe('maze', () => {
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    find('.board').dispatchEvent(event);
    vi.advanceTimersByTime(200);
    return event;
  };
  const place = () => find('.traveller').style.transform;

  /** Follows the wall on the right, which leads out of any maze with one way between two places */
  function solve() {
    const turns = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
    let facing = 1;
    for (let move = 0; move < 500 && find('.maze-screen .again').hidden; move++) {
      for (const turn of [1, 0, 3, 2]) {
        const before = place();
        press(turns[(facing + turn) % 4]);
        if (place() === before) continue;
        facing = (facing + turn) % 4;
        break;
      }
    }
  }

  test('the arrow keys lead to the way out, and never scroll the page', () => {
    expect(place()).toBe('translate(24px, 24px)');
    expect(press('ArrowUp').defaultPrevented).toBe(true);
    expect(place()).toBe('translate(24px, 24px)');
    expect(press('Tab').defaultPrevented).toBe(false);
    solve();
    expect(text('.maze-screen .to-go')).toBe('Done');
    expect(place()).toBe('translate(312px, 408px)');

    find('.maze-screen .again').click();
    expect(place()).toBe('translate(24px, 24px)');
    expect(text('.maze-screen .to-go')).toBe('Find the way out');
  });

  test('a swipe moves the clock', () => {
    const point = (type: string, x: number, y: number) =>
      find('.board').dispatchEvent(
        new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y })
      );
    // From the first corner there is always a way to the right or down
    point('pointerdown', 0, 0);
    point('pointermove', 60, 0);
    point('pointerup', 60, 0);
    point('pointerdown', 0, 0);
    point('pointermove', 0, 60);
    vi.advanceTimersByTime(200);
    expect(place()).not.toBe('translate(24px, 24px)');
  });
});
