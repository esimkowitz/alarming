import { joinNames } from './text';

test('joins names like a sentence', () => {
  expect(joinNames(['Work'])).toBe('Work');
  expect(joinNames(['Work', 'Gym', 'Nap'])).toBe('Work, Gym and Nap');
});
