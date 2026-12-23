import { isPrinted, newPrintedValue, qrPattern } from './printed';

jest.mock('expo-crypto', () => ({
  randomUUID: () => process.getBuiltinModule('node:crypto').randomUUID(),
}));

test('every printed code is another one, and can be told from other codes', () => {
  const values = Array.from({ length: 200 }, newPrintedValue);
  expect(new Set(values).size).toBe(200);
  expect(values.every(isPrinted)).toBe(true);
  expect(isPrinted('https://example.com')).toBe(false);
  expect(isPrinted('5000159461122')).toBe(false);
});

test('the pattern is small, so that a sleepy scan from a distance works', () => {
  const { size, path } = qrPattern(newPrintedValue());
  expect(size).toBe(25);
  // The three corner squares that every QR code has
  expect(path.startsWith('M0 0h7v1h-7z')).toBe(true);
  expect(path).toContain('M18 0h7v1h-7z');
  expect(path).toContain('M0 24h7v1h-7z');
});
