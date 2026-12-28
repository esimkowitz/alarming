import type { Challenge, ChallengeLevel } from '../types';
import { spellOut, withoutAccents } from './keys';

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
    .normalize('NFC')
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/\u00a0/g, ' ');

/** Also what an emoji is put together from: skin tones, the letters of flags, and boxes for digits */
const EMOJI_PARTS =
  /[\p{Extended_Pictographic}\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}\u{e0020}-\u{e007f}\u200d\ufe0f\u20e3]/gu;

/**
 * The user's own sentence as it has to be typed: on one line, and without emoji, which arrive as
 * several characters at once and would look pasted.
 */
export const cleanSentence = (text: string) =>
  text.replace(EMOJI_PARTS, '').normalize('NFC').replace(/\s+/g, ' ').trim();

export const sentenceFor = ({ level, text }: Challenge) =>
  cleanSentence(text ?? '') || SENTENCES[level];

export const wordsIn = (sentence: string) => sentence.split(' ').length;

/** Its level, unless the sentence is the user's own */
export const describeSetting = ({ type, level, text }: Challenge) =>
  type === 'typing' && cleanSentence(text ?? '') ? 'your own' : level;

export interface Typed {
  /** What the text field should hold: what is right, and a letter or word that is not finished */
  field: string;
  /** As much of the sentence as is right, spelled as in the sentence */
  typed: string;
  /** Why the last change was not taken */
  problem: 'wrong' | 'pasted' | null;
}

/** What to say about it */
export const PROBLEMS: Record<NonNullable<Typed['problem']>, string> = {
  wrong: 'Not quite. Check the next letter.',
  pasted: 'One letter at a time.',
};

/** The keys that type a text */
const keysFor = (text: string) => spellOut(plain(text));

/** As far into the sentence as the text goes */
function matched(sentence: string, text: string): string {
  const keys = keysFor(text);
  let end = sentence.length;
  while (end > 0 && !keys.startsWith(keysFor(sentence.slice(0, end)))) end -= 1;
  return sentence.slice(0, end);
}

/**
 * What becomes of a change to the text field.
 *
 * @param before - What the field held until now
 * @param after - What the field holds now
 */
export function type(sentence: string, before: string, after: string): Typed {
  const refuse = (problem: Typed['problem']): Typed => {
    const typed = matched(sentence, before);
    return { field: typed, typed, problem };
  };
  // Nothing types more than one character at a time, so this was pasted, swiped or dictated
  if ([...plain(after)].length - [...plain(before)].length > 1) return refuse('pasted');

  const typed = matched(sentence, after);
  const done = keysFor(typed).length;
  const started = keysFor(after).slice(done);
  if (!started) return { field: typed, typed, problem: null };

  const isUnfinished =
    !/\s/.test(started) &&
    withoutAccents(keysFor(sentence).slice(done)).startsWith(withoutAccents(started));
  return isUnfinished ? { field: after, typed, problem: null } : refuse('wrong');
}

/** How many changes in a row were refused, without getting any further */
export function refusalsAfter(refusals: number, before: string, next: Typed): number {
  if (next.problem) return refusals + 1;
  return next.typed.length > before.length ? 0 : refusals;
}

/** Some sentences cannot be typed with every keyboard, so then there has to be another way */
export const isStuck = (refusals: number) => refusals >= 3;

/** How many words are typed in full */
export function wordsDone(sentence: string, typed: string): number {
  if (typed === sentence) return wordsIn(sentence);
  // A word counts once the space after it is there
  return typed.split(' ').length - 1;
}
