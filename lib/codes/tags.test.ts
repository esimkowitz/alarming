import { tagValue } from './tags';

test('a tag is known by its number, however it is written', () => {
  expect(tagValue('04a2b3c4d5e680')).toBe('04A2B3C4D5E680');
  expect(tagValue('E0040150ABCDEF01')).toBe('E0040150ABCDEF01');
});

test('phones, passports and some cards make up a new number each time', () => {
  expect(tagValue('08a1b2c3')).toBeNull();
  // Only short ones: a long number may start with anything
  expect(tagValue('08a1b2c3d4e5f6')).toBe('08A1B2C3D4E5F6');
});

test('something without a number is no use', () => {
  expect(tagValue('')).toBeNull();
  expect(tagValue('00000000')).toBeNull();
});
