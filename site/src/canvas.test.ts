import { beforeAll, expect, test, vi } from 'vitest';

const root = document.documentElement;
/**
 * A phone's screen on a longer page, of which the last 100 are the footer, without a color of its own.
 * Safari draws the page below the viewport it reports, down to the bottom of the screen.
 */
const SCREEN = 900;
const VIEWPORT = 800;
const PAGE = 3000;

/** happy-dom lays nothing out, so say where each band is */
function place(selector: string, top: number, bottom: number) {
  vi.spyOn(document.querySelector(selector)!, 'getBoundingClientRect').mockReturnValue({
    top,
    height: bottom - top,
    right: 400,
  } as DOMRect);
}

function scrollTo(y: number): string {
  vi.stubGlobal('scrollY', y);
  dispatchEvent(new Event('scroll'));
  return root.style.getPropertyValue('background-color');
}

beforeAll(async () => {
  document.body.innerHTML = `
    <div class="hero" style="background-color: gold"></div>
    <main>
      <section class="quiet" style="background-color: pink"></section>
      <section class="end" style="background-color: green"></section>
    </main>`;
  root.style.setProperty('--end', 'green');
  Object.defineProperty(root, 'clientWidth', { value: 400, configurable: true });
  Object.defineProperty(root, 'scrollHeight', { value: PAGE, configurable: true });
  vi.stubGlobal('innerHeight', VIEWPORT);
  vi.stubGlobal('screen', { height: SCREEN });
  place('.hero', 0, 1000);
  place('.quiet', 1000, 2500);
  place('.end', 2500, 2900);
  await import('./canvas');
});

test('past the top, the color is left to the stylesheet', () => {
  expect(scrollTo(0)).toBe('');
  expect(root.classList.contains('at-top')).toBe(true);
});

// What an iPhone Duo's side column shows
test('further down, the color is the band at the top of the screen', () => {
  expect(scrollTo(1200)).toBe('pink');
  expect(scrollTo(PAGE - SCREEN - 1)).toBe('pink');
  expect(root.classList.contains('at-top')).toBe(false);
});

// Phones show this color below the footer, while the band above can still be at the top
test('once the end can be on screen, the color is the one the page ends in', () => {
  expect(scrollTo(PAGE - SCREEN)).toBe('green');
  // Under Safari's toolbar, below the viewport
  expect(scrollTo(PAGE - VIEWPORT - 50)).toBe('green');
  expect(scrollTo(PAGE - VIEWPORT)).toBe('green');
  // Pulled past the end
  expect(scrollTo(PAGE - VIEWPORT + 60)).toBe('green');
});
