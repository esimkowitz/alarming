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
