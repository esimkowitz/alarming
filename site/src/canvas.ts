/**
 * The color behind the page. Phones show it past the top and bottom when pulled, and an iPhone Duo
 * shows it in its side column, where the page cannot be laid out and no element can be drawn.
 *
 * The page's background is a gradient down its full height, with a color for each band where the
 * band is. Safari's side column only takes a single color, so that is set as the page scrolls.
 */
const root = document.documentElement;

/** Only what runs to the right edge of the page reaches the side column */
const SELECTOR = '.hero, .ways > *, main section';

type Span = { top: number; bottom: number; color: string };
let spans: Span[] = [];
let base = '';

function paintOf(element: Element): string | null {
  const color = getComputedStyle(element).backgroundColor;
  return color === 'rgba(0, 0, 0, 0)' || color === 'transparent' ? null : color;
}

/** The color at a height of the page: the last band over it, so a row wins over its band */
function colorAt(y: number): string {
  let color = base;
  for (const span of spans) if (span.top <= y && y < span.bottom) color = span.color;
  return color;
}

function measure() {
  const edge = root.clientWidth;
  base = getComputedStyle(root).getPropertyValue('--end').trim();
  spans = [];
  for (const element of document.querySelectorAll(SELECTOR)) {
    const rect = element.getBoundingClientRect();
    const color = paintOf(element);
    if (!color || rect.height === 0 || rect.right < edge - 1) continue;
    const top = rect.top + scrollY;
    spans.push({ top, bottom: top + rect.height, color });
  }
}

function paintGradient() {
  const height = root.scrollHeight;

  // Cut the page at every edge of a span, and colour each piece by colorAt
  const cuts = [...new Set([0, height, ...spans.flatMap((s) => [s.top, s.bottom])])]
    .filter((y) => y >= 0 && y <= height)
    .sort((a, b) => a - b);
  const stops: string[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const [from, to] = [cuts[i], cuts[i + 1]];
    if (to <= from) continue;
    stops.push(`${colorAt((from + to) / 2)} ${from}px ${to}px`);
  }

  root.style.setProperty('--page-height', `${height}px`);
  root.style.setProperty('--canvas', `linear-gradient(${stops.join(', ')})`);
}

/**
 * The single color: what shows past the page, and in the side column. It is the band at the top of
 * the screen, but past the top the hero's gold (the class in home.css), and near the end the color
 * the page ends in, which a phone can also show below the footer, without being pulled.
 *
 * Safari draws the page under its toolbar, below the viewport it reports, and doesn't say how far.
 * It is never past the bottom of the screen, so a screen's height before the end is early enough.
 */
function paintSide() {
  if (scrollY <= 0) {
    root.classList.add('at-top');
    root.style.removeProperty('background-color');
  } else {
    const end = root.scrollHeight;
    const nearEnd = scrollY + window.screen.height >= end;
    root.classList.remove('at-top');
    root.style.setProperty('background-color', colorAt(nearEnd ? end - 1 : scrollY));
  }
}

function paint() {
  measure();
  paintGradient();
  paintSide();
}

window.addEventListener('scroll', paintSide, { passive: true });
window.addEventListener('resize', paint);
window.addEventListener('load', paint);
new ResizeObserver(paint).observe(document.body);
paint();
