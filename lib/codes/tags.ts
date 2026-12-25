import type { ScanTarget } from '../types';

/**
 * What a tag is saved as: its number, which every tag has from the factory, so that nothing has to be
 * written to it. Null if it will not have the same number next time.
 */
export function tagValue(id: string): string | null {
  const value = id.toUpperCase();
  if (/^0*$/.test(value)) return null;
  // Phones, passports and some cards make up a new one each time. The standard for tags (ISO 14443-3)
  // has them start with 08, and only numbers of 4 bytes can be made up.
  if (value.length === 8 && value.startsWith('08')) return null;
  return value;
}

/** Why a tag can't be added, or null if it can. */
export function problemWithNewTag(
  value: string | null,
  targets: Pick<ScanTarget, 'type' | 'value' | 'name'>[]
): string | null {
  if (!value) return 'This can’t be used, as its number changes every time. Try a sticker.';
  const same = targets.find((code) => code.type === 'nfc' && code.value === value);
  return same ? `You have this one already. It’s called ${same.name}.` : null;
}
