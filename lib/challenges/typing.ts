import type { Challenge, ChallengeLevel } from '../types';

export const SENTENCES: Record<ChallengeLevel, string> = {
  easy: 'I am out of bed.',
  medium: 'I am out of bed and I’m staying out of it.',
  hard: 'The sun is up, the kettle is on, and I’m not going back to bed today.',
};

/** Long enough to mean something, and short enough to finish in time */
export const MAX_SENTENCE = 120;

/**
 * Keyboards swap these for one another as they see fit, so they count as the same. Each stays one
 * character, except the ellipsis.
 */
const plain = (text: string) =>
  text
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\u00a0/g, ' ');

/**
 * The user's own sentence as it has to be typed: on one line, and without emoji, which arrive as
 * several characters at once and would look pasted.
 */
export const cleanSentence = (text: string) =>
  text
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

export const sentenceFor = ({ level, text }: Challenge) =>
  cleanSentence(text ?? '') || SENTENCES[level];

export const wordsIn = (sentence: string) => sentence.split(' ').length;

/** Its level, unless the sentence is the user's own */
export const describeSetting = ({ type, level, text }: Challenge) =>
  type === 'typing' && cleanSentence(text ?? '') ? 'your own' : level;

export interface Typed {
  /** As much of the sentence as is right, spelled as in the sentence */
  typed: string;
  /** Why the last change was not taken */
  problem: 'wrong' | 'pasted' | null;
}

/**
 * What becomes of a change to the text field.
 *
 * @param before - What was right until now
 * @param after - What the field holds now
 */
export function type(sentence: string, before: string, after: string): Typed {
  const target = plain(sentence);
  const next = plain(after);
  // Nothing types more than one character at a time, so this was pasted, swiped or dictated
  if ([...next].length - [...plain(before)].length > 1) return { typed: before, problem: 'pasted' };
  if (!target.startsWith(next)) return { typed: before, problem: 'wrong' };

  // As far into the sentence as the plain text goes. They differ only around an ellipsis.
  let end = 0;
  while (end < sentence.length && plain(sentence.slice(0, end)).length < next.length) end += 1;
  return { typed: sentence.slice(0, end), problem: null };
}

/** How many words are typed in full */
export function wordsDone(sentence: string, typed: string): number {
  if (typed === sentence) return wordsIn(sentence);
  // A word counts once the space after it is there
  return typed.split(' ').length - 1;
}
