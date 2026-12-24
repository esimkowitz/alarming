import type { Challenge, ChallengeType, ScanTarget } from '../types';

/** The codes for the camera, or the tags to tap. Neither can be used for the other. */
export function codesFor(type: ChallengeType, codes: ScanTarget[]): ScanTarget[] {
  if (type === 'qr') return codes.filter((code) => code.type !== 'nfc');
  return type === 'nfc' ? codes.filter((code) => code.type === 'nfc') : [];
}

/** The codes or tags that stop an alarm. Any one of them will do. */
export const codesOf = ({ type, targetIds }: Challenge, codes: ScanTarget[]) =>
  codesFor(type, codes).filter(({ id }) => targetIds.includes(id));

export const nameOf = (codes: ScanTarget[]) => codes.map(({ name }) => name).join(' or ');

/** Whether there is nothing to go and find, though the challenge asks for it */
export const lacksCode = (challenge: Challenge, codes: ScanTarget[]) =>
  (challenge.type === 'qr' || challenge.type === 'nfc') && codesOf(challenge, codes).length === 0;

/** Gives a challenge a code or tag if it has none that still exists, so that nobody saves it without. */
export function withCode(challenge: Challenge, codes: ScanTarget[]): Challenge {
  if (!lacksCode(challenge, codes)) return challenge;
  return {
    ...challenge,
    targetIds: codesFor(challenge.type, codes)
      .slice(0, 1)
      .map(({ id }) => id),
  };
}
