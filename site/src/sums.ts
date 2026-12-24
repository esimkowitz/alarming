/** The math challenge on the home page, to try. Without this script it is only a picture. */
const SUMS = [
  { text: '17 + 8', answer: 25 },
  { text: '34 + 19', answer: 53 },
  { text: '26 + 45', answer: 71 },
];
const TO_GO = ['Three to go', 'Two to go', 'Last one', 'Done'];
const HINTS = [
  'Every right answer makes the sums sharper.',
  'Getting clearer.',
  'Nearly there.',
  'Tap any key to start over.',
];

const screen = document.querySelector<HTMLElement>('.sums')!;
const part = (name: string) => screen.querySelector<HTMLElement>(`.${name}`)!;

let solved = 0;
let answer = '';

function show(hint = HINTS[solved]) {
  const isDone = solved === SUMS.length;
  screen.dataset.solved = String(solved);
  part('to-go').textContent = TO_GO[solved];
  part('question').textContent = isDone ? '7:01' : SUMS[solved].text;
  part('answer').textContent = isDone ? 'Up!' : answer;
  part('hint').textContent = hint;
}

function press(key: string) {
  if (solved === SUMS.length) {
    solved = 0;
    answer = '';
    show();
  } else if (key === 'delete') {
    answer = answer.slice(0, -1);
    show();
  } else if (key === 'check') {
    if (!answer) return;
    const isRight = Number(answer) === SUMS[solved].answer;
    answer = '';
    if (isRight) solved += 1;
    show(isRight ? undefined : 'Not quite. Have another look.');
  } else if (answer.length < 3) {
    answer += key;
    show();
  }
}

part('keys').addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (button) press(button.value);
});
