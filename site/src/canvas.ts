/**
 * The color behind the page, which phones show when pulled past the top or bottom.
 * At the top it is the gold of the hero; everywhere else it is the color of the bands.
 * CSS cannot tell the two apart, so this only says whether the page is at its top.
 */
const root = document.documentElement;

function paint() {
  // On iPhone, pulling past the top makes scrollY negative, so <= 0 covers it
  root.classList.toggle('at-top', window.scrollY <= 0);
}

window.addEventListener('scroll', paint, { passive: true });
paint();
