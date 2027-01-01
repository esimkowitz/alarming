import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { type Day, streaks } from '../../lib/mornings/stats';
import { withParts } from '../parts';
import { DAYS } from './calendar';

const page = new DOMParser().parseFromString(
  withParts(readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf-8'), 'index.html'),
  'text/html'
);

test('the month has a clock for each day', () => {
  const days = [...page.querySelectorAll('.calendar > span')];
  expect(days.map((day) => day.textContent)).toEqual(DAYS.map((_, index) => `${index + 1}`));
  expect(days.every((day) => day.querySelector('svg circle'))).toBe(true);
  // 7:04
  const hands = [...days[0].querySelectorAll('path')].map((hand) => hand.getAttribute('transform'));
  expect(hands).toEqual(['rotate(212)', 'rotate(24)']);
});

test('weeks start on Monday, as in the app', () => {
  // The first was a Tuesday
  expect(page.querySelector<HTMLElement>('.calendar > span')!.style.gridColumnStart).toBe('2');
});

test('the widget has the streak of that month', () => {
  const days = new Map<string, Day>();
  DAYS.forEach(({ kind }, index) => {
    if (kind !== 'up' && kind !== 'gaveIn') return;
    days.set(`2026-12-${String(index + 1).padStart(2, '0')}`, { outcome: kind, upAt: null });
  });
  const { current, longest } = streaks(days);
  const widget = page.querySelector('.widgets > :last-child')!;
  expect(widget.querySelector('strong')!.textContent).toBe(`${current}`);
  expect(widget.textContent).toContain(`Longest ${longest}`);
  expect(widget.getAttribute('aria-label')).toContain(
    `${current} mornings in a row, longest ${longest}`
  );
});
