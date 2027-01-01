import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { LOOK_MS } from '../../../lib/challenges/memory';
import { DEFAULT_SETTINGS } from '../../../lib/types';
import { parsePage } from '../../testPages';
import { TURN_MS } from './memory';

const HOME = parsePage('index.html');

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const text = (selector: string) => find(selector).textContent;
const click = (selector: string) => find(selector).click();

/** The one that the phone shows */
const shown = () =>
  all('.phone > .screen:not([hidden])').map((screen) => screen.classList[1].replace('-screen', ''));
const open = (way: string) => {
  click('.stop');
  click(`.way.${way}`);
};

beforeEach(async () => {
  vi.useFakeTimers();
  // happy-dom can't animate, or hold on to a pointer
  Element.prototype.animate = vi.fn();
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  // Only the first screen of the real page, so that nothing else is loaded
  document.body.innerHTML = HOME.querySelector('.hero')!.outerHTML;
  vi.resetModules();
  await import('./index');
});
afterEach(() => vi.useRealTimers());

describe('the morning', () => {
  const press = (pointerType: string, selector: string) => {
    find(selector).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType }));
    click(selector);
  };

  test('rings, and is over once a challenge is done', () => {
    expect(shown()).toEqual(['ringing']);
    click('.stop');
    expect(shown()).toEqual(['list']);
    click('.way.scan');
    expect(shown()).toEqual(['scan']);
    click('.kettle');
    expect(text('.caption')).toBe('Done!');
    expect(shown()).toEqual(['scan']);
    vi.runAllTimers();
    expect(shown()).toEqual(['up']);

    click('.another');
    expect(shown()).toEqual(['list']);
    expect(all('.way.done')).toEqual([find('.way.scan')]);
    click('.way.tag');
    click('.scan-tag');
    vi.runAllTimers();
    click('.ring-again');
    expect(shown()).toEqual(['ringing']);
  });

  test('every way to prove it has a screen, and a way back to the list', () => {
    const ways = all('.way').map((row) => (row as HTMLButtonElement).value);
    expect(ways).toHaveLength(6);
    click('.stop');
    for (const way of ways) {
      click(`.way.${way}`);
      expect(shown()).toEqual([way]);
      click(`.${way}-screen .back`);
      expect(shown()).toEqual(['list']);
      expect(document.activeElement).toBe(find(`.way.${way}`));
    }
    expect(all('.way.done')).toEqual([]);
  });

  test('going back right after it is done stays on the list', () => {
    open('scan');
    click('.kettle');
    click('.scan-screen .back');
    vi.runAllTimers();
    expect(shown()).toEqual(['list']);
  });

  test('has the snoozes of a new alarm, until they are used up', () => {
    const { defaultMaxSnoozes, defaultSnoozeDurationMinutes } = DEFAULT_SETTINGS;
    for (let left = defaultMaxSnoozes; left > 0; left--) {
      expect(text('.snooze')).toBe(`Snooze ${defaultSnoozeDurationMinutes} min, ${left} left`);
      click('.snooze');
      expect(shown()).toEqual(['ringing']);
    }
    expect(find('.snooze').hidden).toBe(true);

    open('scan');
    click('.kettle');
    vi.runAllTimers();
    click('.ring-again');
    expect(find('.snooze').hidden).toBe(false);
    expect(text('.snooze')).toContain(`${defaultMaxSnoozes} left`);
  });

  test('a challenge gets the keys, unless a phone would bring up its keyboard', () => {
    click('.stop');
    press('mouse', '.way.typing');
    expect(document.activeElement).toBe(find('.field'));
    click('.typing-screen .back');
    // Its cards take the keys each for themselves
    press('mouse', '.way.memory');
    expect(document.activeElement).toBe(find('.memory-screen'));
    click('.memory-screen .back');
    press('touch', '.way.typing');
    expect(document.activeElement).toBe(find('.typing-screen'));
  });

  test('leaves the focus alone when it is somewhere else by then', () => {
    open('scan');
    click('.kettle');
    find('.button').focus();
    vi.runAllTimers();
    expect(shown()).toEqual(['up']);
    expect(document.activeElement).toBe(find('.button'));
  });
});

describe('math', () => {
  beforeEach(() => open('math'));

  const press = (...keys: string[]) => {
    for (const key of keys) find(`.keys [value="${key}"]`).click();
  };
  const answer = () => {
    const [a, b] = text('.question')!.split(' + ').map(Number);
    return String(a + b);
  };
  const solve = () => press(...answer(), 'check');

  test('a right answer moves on, sharpens and cools', () => {
    expect(text('.math-screen .to-go')).toBe('Three to go');
    press(...answer());
    expect(text('.answer')).toBe(answer());
    press('check');
    expect(text('.math-screen .to-go')).toBe('Two to go');
    expect(text('.answer')).toBe('');
    const { style } = find('.math-screen');
    expect(Number(style.getPropertyValue('--left'))).toBeCloseTo(2 / 3);
    expect(style.getPropertyValue('--now')).toContain('var(--wake-2) 0%, var(--wake-1)');
  });

  test('a wrong answer stays on the same sum and says so', () => {
    const question = text('.question');
    press('0', 'check');
    expect(text('.question')).toBe(question);
    expect(text('.answer')).toBe('');
    expect(text('.math-screen .hint')).toBe('Not quite. Have another look.');
  });

  test('delete takes back a digit, and an answer has at most three', () => {
    press('1', '2', '3', '4', 'delete');
    expect(text('.answer')).toBe('12');
  });

  test('also takes the keys of a real keyboard', () => {
    for (const key of ['7', 'Backspace', ...answer(), 'Enter']) {
      find('.keys').dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    expect(text('.math-screen .to-go')).toBe('Two to go');
  });

  test('three right answers get you up, and the next time it starts over', () => {
    for (let sum = 0; sum < 3; sum++) solve();
    expect(text('.answer')).toBe('Up!');
    press('4');
    expect(text('.answer')).toBe('Up!');
    vi.runAllTimers();
    expect(shown()).toEqual(['up']);

    click('.another');
    click('.way.math');
    expect(text('.math-screen .to-go')).toBe('Three to go');
    solve();
    expect(text('.math-screen .to-go')).toBe('Two to go');
  });
});

describe('memory', () => {
  beforeEach(() => open('memory'));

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
    while (text('.memory-screen .to-go') !== 'Done') {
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
  beforeEach(() => open('typing'));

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
  beforeEach(() => open('maze'));

  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    find('.board').dispatchEvent(event);
    vi.advanceTimersByTime(200);
    return event;
  };
  const place = () => find('.traveller').style.transform;
  const isDone = () => text('.maze-screen .to-go') === 'Done';

  /** Follows the wall on the right, which leads out of any maze with one way between two places */
  function solve() {
    const turns = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
    let facing = 1;
    for (let move = 0; move < 500 && !isDone(); move++) {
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
    expect(isDone()).toBe(true);
    expect(place()).toBe('translate(312px, 408px)');

    click('.maze-screen .back');
    click('.way.maze');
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
