import { PROBLEMS, SENTENCES, type, wordsDone, wordsIn } from '../../../lib/challenges/typing';
import { Screen } from './screen';

const SENTENCE = SENTENCES.medium;

export function typingChallenge(): Screen {
  let field = '';

  const screen = new Screen('typing-screen', {
    total: wordsIn(SENTENCE),
    heading: 'One sentence',
    start: () => change(''),
  });
  // Out of sight: the sentence itself shows what is typed
  const input = screen.part<HTMLInputElement>('field');

  function change(text: string) {
    const next =
      text === '' ? { field: '', typed: '', problem: null } : type(SENTENCE, field, text);
    field = next.field;
    // Only if it differs, as this ends what a phone's keyboard was putting together
    if (input.value !== field) input.value = field;

    // Deleting and typing a word again must not count it twice
    const words = wordsDone(SENTENCE, next.typed);
    while (screen.done < words) screen.step();

    const rest = SENTENCE.slice(next.typed.length);
    screen.part('typed').textContent = next.typed;
    screen.part('next').textContent = rest.slice(0, 1);
    screen.part('rest').textContent = rest.slice(1);
    screen.part('hint').textContent = hintFor(next.problem);
    if (next.problem) screen.shake(screen.part('sentence'));
  }

  function hintFor(problem: keyof typeof PROBLEMS | null) {
    if (problem) return PROBLEMS[problem];
    return screen.isDone ? 'Every word of it.' : 'Autocorrect and paste are off.';
  }

  input.addEventListener('input', () => {
    if (screen.isDone) input.value = field;
    else change(input.value);
  });
  // So that the next letter goes at the end, wherever the sentence was tapped
  input.addEventListener('focus', () => input.setSelectionRange(field.length, field.length));
  // The keys in the picture are only drawn, so a tap on them brings up the real ones
  screen.part('drawn-keys').addEventListener('click', () => screen.focus());

  return screen;
}
