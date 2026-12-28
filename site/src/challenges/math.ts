import {
  createSums,
  encourage,
  MAX_DIGITS,
  type Sum,
  SUMS_PER_CHALLENGE,
} from '../../../lib/challenges/math';
import { Screen } from './screen';

/** The one that the page already shows, so that it does not change while someone reads it */
const FIRST: Sum = { text: '17 + 8', spoken: '17 plus 8', answer: 25 };

export function mathChallenge(): Screen {
  let sums = [FIRST, ...createSums('medium', SUMS_PER_CHALLENGE - 1)];
  let answer = '';

  const screen = new Screen('math-screen', {
    total: SUMS_PER_CHALLENGE,
    start() {
      sums = createSums('medium');
      answer = '';
      show();
    },
  });

  function show(hint = encourage(screen.done, SUMS_PER_CHALLENGE)) {
    screen.part('question').textContent = screen.isDone ? '7:01' : sums[screen.done].text;
    screen.part('answer').textContent = screen.isDone ? 'Up!' : answer;
    screen.part('hint').textContent = hint;
  }

  function check() {
    if (answer === '') return;
    const isRight = Number(answer) === sums[screen.done].answer;
    answer = '';
    if (isRight) {
      screen.step();
      show();
    } else {
      show('Not quite. Have another look.');
      screen.shake(screen.part('answer'));
    }
  }

  function press(key: string) {
    if (screen.isDone) return;
    if (key === 'check') return check();
    if (key === 'delete') answer = answer.slice(0, -1);
    else if (answer.length < MAX_DIGITS) answer += key;
    show();
  }

  const keys = screen.part('keys');
  keys.addEventListener('click', (event) => {
    const key = (event.target as Element).closest('button')?.value;
    if (key) press(key);
  });
  // Also the real ones
  keys.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^\d$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') press('delete');
    // On one of the drawn keys, this presses that one
    else if (event.key === 'Enter' && event.target === keys) press('check');
  });

  return screen;
}
