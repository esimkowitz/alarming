import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, resolve } from 'path';

import { Links } from './Links';

const ROOT = resolve(__dirname, '..');
const SITE = join(ROOT, 'site/public');

const redirects = readFileSync(join(SITE, '_redirects'), 'utf-8')
  .split('\n')
  .filter((line) => line.startsWith('/'))
  .map((line) => line.split(/\s+/)[0]);

test.each(Object.entries(Links))('%s leads somewhere', (_, link) => {
  const { origin, pathname, search, hash } = new URL(link);
  expect(origin).toBe('https://alarming.app');
  // Nothing about the user or the app belongs in an address
  expect(search + hash).toBe('');

  const hasPage = [`${pathname}.html`, `${pathname}/index.html`].some((file) =>
    existsSync(join(SITE, file))
  );
  expect(hasPage || redirects.includes(pathname)).toBe(true);
});

test('a page never has a redirect as well, which would hide it', () => {
  const hidden = redirects.filter((path) =>
    [`${path}.html`, `${path}/index.html`].some((file) => existsSync(join(SITE, file)))
  );
  expect(hidden).toEqual([]);
});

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
