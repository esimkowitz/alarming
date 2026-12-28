import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { withParts } from '../parts';
import { DAYS } from './calendar';

const page = new DOMParser().parseFromString(
  withParts(readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf-8')),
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

test('the widget has the streak of that month', () => {
  // As in the app, a day without an alarm does not end a run
  const runs = [0];
  for (const { kind } of DAYS) {
    if (kind === 'up') runs[runs.length - 1]++;
    if (kind === 'gaveIn') runs.push(0);
  }
  const widget = page.querySelector('.widgets > :last-child')!;
  expect(widget.querySelector('strong')!.textContent).toBe(`${runs.at(-1)}`);
  expect(widget.textContent).toContain(`Longest ${Math.max(...runs)}`);
  expect(widget.getAttribute('aria-label')).toContain(
    `${runs.at(-1)} mornings in a row, longest ${Math.max(...runs)}`
  );
});
