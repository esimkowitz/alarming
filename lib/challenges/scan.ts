import type { Challenge, ScanTarget } from '../types';

/** Codes that the camera can read, unlike an NFC tag */
export const scannable = (codes: ScanTarget[]) => codes.filter(({ type }) => type !== 'nfc');

/** The codes that stop an alarm. Any one of them will do. */
export const codesOf = ({ targetIds }: Challenge, codes: ScanTarget[]) =>
  scannable(codes).filter(({ id }) => targetIds.includes(id));

export const nameOf = (codes: ScanTarget[]) => codes.map(({ name }) => name).join(' or ');

/** Gives a scan challenge a code if it has none that still exists, so that nobody saves it without. */
export function withCode(challenge: Challenge, codes: ScanTarget[]): Challenge {
  if (challenge.type !== 'qr' || codesOf(challenge, codes).length > 0) return challenge;
  return {
    ...challenge,
    targetIds: scannable(codes)
      .slice(0, 1)
      .map(({ id }) => id),
  };
}
