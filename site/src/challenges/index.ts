/**
 * The phone on the first screen of the home page. It goes through a morning as the app does: the alarm
 * rings, and only a challenge stops it. Here visitors also pick the challenge, so that they can try them
 * all. Those play by the app's own rules (`lib/challenges/`), and what is here only draws them. Without
 * this script, the phone is a picture of a ringing alarm.
 */
import { calmQuery } from '../calm';
import { mathChallenge } from './math';
import { mazeChallenge } from './maze';
import { memoryChallenge } from './memory';
import type { Screen } from './screen';
import { typingChallenge } from './typing';

/** Scan and Tap a tag are pictures, as there is nothing to walk to: a tap is enough for them */
const CHALLENGES: Record<string, Screen> = {
  math: mathChallenge(),
  memory: memoryChallenge(),
  typing: typingChallenge(),
  maze: mazeChallenge(),
};
/** How long a challenge shows that it is done */
const DONE_MS = 1500;
/** As many as a new alarm has in the app */
const SNOOZES = 3;

const find = (selector: string) => document.querySelector<HTMLElement>(`.try ${selector}`)!;
const phone = find('.phone');
const caption = find('.caption');
const snooze = find('.snooze');

/** The name of the screen in the phone: `ringing`, `list`, `up` or a challenge */
let current = 'ringing';
/** The challenge that was picked last */
let picked = '';
let snoozesLeft = SNOOZES;
let timer = 0;

/** What someone last pressed something with. A keyboard has no pointer. */
let pointer: string | null = null;
phone.addEventListener('pointerdown', (event) => {
  pointer = event.pointerType;
});
phone.addEventListener('keydown', () => {
  pointer = null;
});

/** Opens another screen in the phone. The words above it say what to do there. */
function show(name: string, words: string) {
  clearTimeout(timer);
  const focused = document.activeElement;
  const isElsewhere = focused && focused !== document.body && !phone.contains(focused);

  current = name;
  caption.textContent = words;
  for (const screen of phone.children as HTMLCollectionOf<HTMLElement>) {
    screen.hidden = !screen.classList.contains(`${name}-screen`);
  }

  // What had the focus may be gone now
  if (isElsewhere) return;
  const row = name === 'list' && picked ? find(`.way.${picked}`) : null;
  // Not with a finger, as the keyboard of a phone would cover half of the screen
  if (CHALLENGES[name] && pointer !== 'touch') CHALLENGES[name].focus();
  else (row ?? find(`.${name}-screen`)).focus({ preventScroll: true });
}

function ring() {
  snoozesLeft = SNOOZES;
  showSnoozes();
  show('ringing', 'It’s seven. Make it stop.');
}

function showSnoozes() {
  snooze.textContent = `Snooze 10 min, ${snoozesLeft} left`;
  snooze.hidden = snoozesLeft === 0;
}

const showList = () => show('list', 'Now pick how you’ll prove it');

function open(way: string) {
  picked = way;
  // From the start, also after it was left halfway
  CHALLENGES[way]?.restart();
  show(way, CHALLENGES[way] ? 'Do this, and it lets you off' : 'In the app, you’d walk there');
  // A part of the phone may be off the screen, and a maze needs all of it
  phone.scrollIntoView({ behavior: calmQuery().matches ? 'auto' : 'smooth', block: 'nearest' });
}

function finish() {
  const row = find(`.way.${current}`);
  row.classList.add('done');
  row.setAttribute('aria-description', 'Done');
  caption.textContent = 'Done!';
  clearTimeout(timer);
  timer = window.setTimeout(() => show('up', 'And that’s how it lets you off'), DONE_MS);
}

find('.stop').addEventListener('click', showList);
snooze.addEventListener('click', () => {
  snoozesLeft -= 1;
  showSnoozes();
  caption.textContent = snoozesLeft > 0 ? 'Ten minutes later…' : 'That was the last snooze.';
  if (snoozesLeft === 0) find('.stop').focus({ preventScroll: true });
});
for (const row of phone.querySelectorAll<HTMLButtonElement>('.way')) {
  row.addEventListener('click', () => open(row.value));
}
for (const back of phone.querySelectorAll('.back')) back.addEventListener('click', showList);
for (const screen of Object.values(CHALLENGES)) screen.onDone = finish;
for (const name of ['.kettle', '.scan-tag']) find(name).addEventListener('click', finish);
find('.another').addEventListener('click', showList);
find('.ring-again').addEventListener('click', ring);
