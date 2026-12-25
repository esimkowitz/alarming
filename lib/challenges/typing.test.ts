import type { Challenge } from '../types';
import {
  cleanSentence,
  describeSetting,
  isStuck,
  refusalsAfter,
  sentenceFor,
  SENTENCES,
  type,
  wordsDone,
  wordsIn,
} from './typing';

const challenge: Challenge = { type: 'typing', level: 'medium', targetIds: [] };

/** Types one character after the other, as a keyboard does */
function typeAll(sentence: string, characters: string) {
  let now = { field: '', typed: '' };
  for (const character of characters) now = type(sentence, now.field, now.field + character);
  return now.typed;
}

/** What the field holds after each key, on a keyboard that changes what is there already */
function compose(sentence: string, fields: string[]) {
  let field = '';
  return fields.map((after) => {
    const next = type(sentence, field, after);
    field = next.field;
    return next.problem ?? next.typed;
  });
}

test('the own sentence is used if there is one', () => {
  expect(sentenceFor(challenge)).toBe(SENTENCES.medium);
  expect(sentenceFor({ ...challenge, text: '  Up\nand   at them ' })).toBe('Up and at them');
  expect(sentenceFor({ ...challenge, text: '   ' })).toBe(SENTENCES.medium);
});

test('emoji are left out, or the sentence could not be typed', () => {
  expect(cleanSentence('Coffee ☕️ now 👨‍👩‍👧')).toBe('Coffee now');
  expect(cleanSentence('7 a.m. #1')).toBe('7 a.m. #1');
});

test.each([
  ['a flag', 'Go 🇺🇸 team', 'Go team'],
  [
    'the flag of a part of a country',
    'Go 🏴\u{e0067}\u{e0062}\u{e0073}\u{e0063}\u{e0074}\u{e007f} team',
    'Go team',
  ],
  ['a skin tone', 'Up 👍🏽 now', 'Up now'],
  ['a digit in a box', 'Step 1️⃣ first', 'Step 1 first'],
])('nothing is left of %s', (_, text, clean) => {
  expect(cleanSentence(text)).toBe(clean);
});

test('an accent is one character, however it was saved', () => {
  expect(cleanSentence('cafe\u0301')).toBe('caf\u00e9');
  expect(typeAll('caf\u00e9', 'café')).toBe('caf\u00e9');
  expect(type('caf\u00e9', 'caf', 'cafe\u0301').typed).toBe('caf\u00e9');
});

test('Korean is typed letter by letter, also when one first joins the syllable before it', () => {
  const fields = ['ㅇ', '이', '일', '일ㅇ', '일어', '일언', '일어나', '일어낮', '일어나자'];
  expect(compose('일어나자', fields)).toEqual([
    '',
    '',
    '일',
    '일',
    '일어',
    '일어',
    '일어나',
    '일어나',
    '일어나자',
  ]);
  // 괜 is ㄱ ㅗ ㅐ ㄴ, and 않 is ㅇ ㅏ ㄴ ㅎ
  expect(compose('괜않', ['ㄱ', '고', '괘', '괜', '괜ㅇ', '괜아', '괜안', '괜않']).at(-1)).toBe(
    '괜않'
  );
  expect(compose('일어나자', ['ㅇ', '아'])).toEqual(['', 'wrong']);
});

test('Vietnamese may get its accents at the end of a word, but not later', () => {
  const word = ['T', 'Ti', 'Tie', 'Tiê', 'Tiên', 'Tiêng'];
  expect(compose('Tiếng Việt', [...word, 'Tiếng', 'Tiếng ']).at(-1)).toBe('Tiếng ');
  expect(compose('Tiếng Việt', [...word, 'Tiêng ']).at(-1)).toBe('wrong');
  expect(compose('Đi', ['D', 'Đ', 'Đi'])).toEqual(['', 'Đ', 'Đi']);
});

test('after a wrong key, the field holds only what is right', () => {
  expect(type('café au lait', 'cafe', 'cafe ')).toEqual({
    field: 'caf',
    typed: 'caf',
    problem: 'wrong',
  });
});

test('there is a way out after three refusals without getting any further', () => {
  const sentence = '早上好';
  let refusals = 0;
  for (const key of ['z', 'a', 'o']) {
    expect(isStuck(refusals)).toBe(false);
    refusals = refusalsAfter(refusals, '', type(sentence, '', key));
  }
  expect(isStuck(refusals)).toBe(true);
});

test('getting further starts the refusals over, but deleting does not', () => {
  expect(refusalsAfter(2, 'I ', type('I am', 'I ', 'I a'))).toBe(0);
  expect(refusalsAfter(2, 'I ', type('I am', 'I ', 'I'))).toBe(2);
});

test('every built-in sentence can be typed with straight quotes', () => {
  for (const sentence of Object.values(SENTENCES)) {
    expect(typeAll(sentence, sentence.replaceAll('’', "'"))).toBe(sentence);
  }
});

test('curly quotes type a sentence with straight ones', () => {
  expect(typeAll("I'm up", 'I’m up')).toBe("I'm up");
});

test('the keyboard may turn three dots into an ellipsis, and the other way round', () => {
  expect(type('Up... now', 'Up..', 'Up…').typed).toBe('Up...');
  expect(typeAll('Up… now', 'Up... now')).toBe('Up… now');
});

test('a wrong character or capital is not taken', () => {
  expect(type('I am up', 'I ', 'I A')).toEqual({ field: 'I ', typed: 'I ', problem: 'wrong' });
});

test('several characters at once are not taken, even if they are right', () => {
  expect(type('I am up', 'I ', 'I am up')).toEqual({
    field: 'I ',
    typed: 'I ',
    problem: 'pasted',
  });
});

test('characters can be deleted', () => {
  expect(type('I am up', 'I am', 'I a')).toEqual({ field: 'I a', typed: 'I a', problem: null });
});

test('a word counts once the next one can begin, and the last one at its end', () => {
  expect(wordsIn('I am up.')).toBe(3);
  expect(wordsDone('I am up.', 'I')).toBe(0);
  expect(wordsDone('I am up.', 'I ')).toBe(1);
  expect(wordsDone('I am up.', 'I am up')).toBe(2);
  expect(wordsDone('I am up.', 'I am up.')).toBe(3);
});

test('a challenge is described by its level or as the own sentence', () => {
  expect(describeSetting(challenge)).toBe('medium');
  expect(describeSetting({ ...challenge, text: 'Up' })).toBe('your own');
  expect(describeSetting({ ...challenge, type: 'math', text: 'Up' })).toBe('medium');
});
