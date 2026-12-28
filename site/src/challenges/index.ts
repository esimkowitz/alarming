/**
 * The first screen of the home page, where the challenges can be tried. They play by the app's own rules
 * (`lib/challenges/`), and what is here only draws them. The styles show the challenge that is picked, so
 * without this script they are still pictures.
 */
import { mathChallenge } from './math';
import { mazeChallenge } from './maze';
import { memoryChallenge } from './memory';
import type { Screen } from './screen';
import { typingChallenge } from './typing';

const SCREENS: Record<string, Screen> = {
  math: mathChallenge(),
  memory: memoryChallenge(),
  typing: typingChallenge(),
  maze: mazeChallenge(),
};

const phone = document.querySelector('.hero .phone')!;

/** How the last one was picked: with the arrow keys, someone may still be on the way to another */
let pointer: string | null = null;
const ways = document.querySelector('.ways')!;
ways.addEventListener('pointerdown', (event) => {
  pointer = (event as PointerEvent).pointerType;
});
ways.addEventListener('keydown', () => {
  pointer = null;
});

ways.addEventListener('click', (event) => {
  // A click on a row comes a second time, from its radio button
  if (!(event.target instanceof HTMLInputElement) || pointer === null) return;
  // The keyboard goes to the challenge, but not on a phone, where it would cover half of the screen
  if (pointer === 'mouse') SCREENS[event.target.value]?.focus();

  // On a phone the picture is below the rows
  if (phone.getBoundingClientRect().top < innerHeight * 0.6) return;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  phone.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth', block: 'center' });
});
