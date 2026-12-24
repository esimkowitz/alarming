import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, test } from 'vitest';

import { withParts } from './parts';

const ROOT = import.meta.dirname;
const read = (file: string) => readFileSync(resolve(ROOT, file), 'utf-8');

const pages = readdirSync(ROOT).filter((file) => file.endsWith('.html'));
const addressOf = (page: string) => (page === 'index.html' ? '/' : `/${page.slice(0, -5)}`);

const redirects = read('public/_redirects')
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(/\s+/));
const addresses = [...pages.map(addressOf), ...redirects.map(([from]) => from)];

const parse = (page: string) => new DOMParser().parseFromString(withParts(read(page)), 'text/html');
const values = (page: Document, attribute: string) =>
  [...page.querySelectorAll(`[${attribute}]`)].map((element) => element.getAttribute(attribute)!);

describe.each(pages)('%s', (file) => {
  const page = parse(file);

  test('links only to addresses that exist', () => {
    const links = [...page.querySelectorAll('a')].map((link) => link.getAttribute('href')!);
    const local = links.filter((link) => link.startsWith('/')).map((link) => link.split('#')[0]);
    expect(local.filter((link) => !addresses.includes(link))).toEqual([]);
  });

  test('loads only files of our own, which exist', () => {
    const files = [
      ...values(page, 'src'),
      ...[...page.querySelectorAll('link:not([rel=canonical])')].map((link) =>
        link.getAttribute('href')!
      ),
    ];
    expect(files.length).toBeGreaterThan(0);
    const missing = files.filter(
      (name) =>
        !name.startsWith('/') ||
        name.startsWith('//') ||
        !(existsSync(resolve(ROOT, `.${name}`)) || existsSync(resolve(ROOT, `public${name}`)))
    );
    expect(missing).toEqual([]);
  });

  test('has a title, and says its own address', () => {
    expect(page.title).toContain('Alarming');
    if (file === '404.html') return;
    const address = `https://alarming.app${addressOf(file)}`;
    expect(page.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(address);
    expect(page.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(address);
  });

  test('has a donation link only on the home page', () => {
    if (file !== 'index.html') expect(page.querySelector('a[href="/donate"]')).toBeNull();
  });
});

test('no redirect hides a page', () => {
  const hidden = redirects
    .map(([from]) => from)
    .filter((from) => pages.map(addressOf).includes(from));
  expect(hidden).toEqual([]);
});

test('redirects within the site lead to a page', () => {
  const targets = redirects.map(([, to]) => to).filter((to) => to.startsWith('/'));
  expect(targets.filter((to) => !pages.map(addressOf).includes(to))).toEqual([]);
});
