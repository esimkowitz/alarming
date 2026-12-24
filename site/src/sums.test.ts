import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { beforeEach, expect, test, vi } from 'vitest';

const HOME = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf-8');

const text = (name: string) => document.querySelector(`.sums .${name}`)!.textContent;
const solved = () => document.querySelector<HTMLElement>('.sums')!.dataset.solved;

function press(...keys: string[]) {
  for (const key of keys) {
    document.querySelector<HTMLButtonElement>(`.keys button[value="${key}"]`)!.click();
  }
}

beforeEach(async () => {
  // Only the challenge from the real page, so that nothing else is loaded
  const page = new DOMParser().parseFromString(HOME, 'text/html');
  document.body.innerHTML = page.querySelector('.sums')!.outerHTML;
  vi.resetModules();
  await import('./sums');
});

test('a right answer moves on to the next sum', () => {
  press('2', '5');
  expect(text('answer')).toBe('25');
  press('check');
  expect(solved()).toBe('1');
  expect(text('question')).toBe('34 + 19');
  expect(text('answer')).toBe('');
  expect(text('to-go')).toBe('Two to go');
});

test('a wrong answer stays on the same sum and says so', () => {
  press('9', 'check');
  expect(solved()).toBe('0');
  expect(text('question')).toBe('17 + 8');
  expect(text('answer')).toBe('');
  expect(text('hint')).toBe('Not quite. Have another look.');
});

test('delete takes back a digit, and an answer has at most three', () => {
  press('1', '2', '3', '4');
  expect(text('answer')).toBe('123');
  press('delete');
  expect(text('answer')).toBe('12');
});

test('OK does nothing without an answer', () => {
  press('check');
  expect(text('hint')).toBe('Every right answer makes the sums sharper.');
});

test('three right answers get you up, and any key starts over', () => {
  press('2', '5', 'check', '5', '3', 'check', '7', '1', 'check');
  expect(solved()).toBe('3');
  expect(text('answer')).toBe('Up!');
  press('4');
  expect(solved()).toBe('0');
  expect(text('question')).toBe('17 + 8');
  expect(text('answer')).toBe('');
});
