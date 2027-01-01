import { afterEach, expect, test, vi } from 'vitest';

import { parsePage } from '../testPages';

afterEach(() => vi.useRealTimers());

test('the copyright notice has the year of the visit, not of the deploy', async () => {
  vi.useFakeTimers({ now: new Date(2027, 5, 1) });
  document.body.innerHTML = parsePage('index.html').querySelector('footer')!.outerHTML;
  const notice = () => document.getElementById('copyright')!.textContent;
  expect(notice()).toBe('© 2027 Evan Simkowitz');

  vi.setSystemTime(new Date(2028, 0, 1));
  await import('./year');
  expect(notice()).toBe('© 2028 Evan Simkowitz');
});
