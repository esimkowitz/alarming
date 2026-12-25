import type { Challenge } from '../types';
import {
  cleanSentence,
  describeSetting,
  sentenceFor,
  SENTENCES,
  type,
  wordsDone,
  wordsIn,
} from './typing';

const challenge: Challenge = { type: 'typing', level: 'medium', targetIds: [] };

/** Types one character after the other, as a keyboard does */
function typeAll(sentence: string, characters: string) {
  let typed = '';
  for (const character of characters) typed = type(sentence, typed, typed + character).typed;
  return typed;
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
  expect(type('I am up', 'I ', 'I A')).toEqual({ typed: 'I ', problem: 'wrong' });
});

test('several characters at once are not taken, even if they are right', () => {
  expect(type('I am up', 'I ', 'I am up')).toEqual({ typed: 'I ', problem: 'pasted' });
});

test('characters can be deleted', () => {
  expect(type('I am up', 'I am', 'I a')).toEqual({ typed: 'I a', problem: null });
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
