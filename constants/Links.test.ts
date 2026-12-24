import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';

import { Links } from './Links';

const ROOT = resolve(__dirname, '..');
const SITE = join(ROOT, 'site');

const redirects = readFileSync(join(SITE, 'public/_redirects'), 'utf-8')
  .split('\n')
  .filter((line) => line.startsWith('/'))
  .map((line) => line.split(/\s+/)[0]);

/** Vite builds each HTML file in `site`: support.html is /support */
const hasPage = (path: string) =>
  existsSync(join(SITE, path === '/' ? 'index.html' : `${path}.html`));
const leadsSomewhere = (path: string) => hasPage(path) || redirects.includes(path);

test.each(Object.entries(Links))('%s leads somewhere', (_, link) => {
  const { origin, pathname, search, hash } = new URL(link);
  expect(origin).toBe('https://alarming.app');
  // Nothing about the user or the app belongs in an address
  expect(search + hash).toBe('');

  expect(leadsSomewhere(pathname)).toBe(true);
});

test('a page never has a redirect as well, which would hide it', () => {
  expect(redirects.filter(hasPage)).toEqual([]);
});

const htmlIn = (folder: string) =>
  readdirSync(join(SITE, folder))
    .filter((file) => file.endsWith('.html'))
    .map((file) => join(folder, file));

test.each([...htmlIn('.'), ...htmlIn('src/parts')])('links in %s lead somewhere', (file) => {
  const links = readFileSync(join(SITE, file), 'utf-8').matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g);
  expect([...links].map(([, path]) => path).filter((path) => !leadsSomewhere(path))).toEqual([]);
});

// The app opens these, and Apple restricts links from an app to other ways of paying
test.each(['support.html', 'privacy.html', 'terms.html', ...htmlIn('src/parts')])(
  'no donation link in %s',
  (file) => {
    expect(readFileSync(join(SITE, file), 'utf-8')).not.toContain('/donate');
  }
);

test.each(['app/(session)', 'components/challenges'])('no links in %s', (folder) => {
  const files = readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf-8' }).filter(
    (file) => /\.tsx?$/.test(file)
  );
  expect(files.length).toBeGreaterThan(0);

  const withLinks = files.filter((file) =>
    /constants\/Links|AboutRows/.test(readFileSync(join(ROOT, folder, file), 'utf-8'))
  );
  expect(withLinks).toEqual([]);
});
