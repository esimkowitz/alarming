import { previewGain } from './volume';

// The same as RingSound.gain, which makes the sound of the alarm
test.each([
  [1, 1],
  [0.5, 0.25],
  [0.2, 0.04],
])('a preview at %f plays at %f', (volume, gain) => {
  expect(previewGain(volume)).toBeCloseTo(gain);
});

test('is never quieter than the quietest alarm, or louder than the original', () => {
  expect(previewGain(0)).toBeCloseTo(0.04);
  expect(previewGain(1.5)).toBe(1);
});
