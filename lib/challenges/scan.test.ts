import type { Challenge, ScanTarget } from '../types';
import { codesOf, nameOf, withCode } from './scan';

const code = (id: string, name: string, type: ScanTarget['type'] = 'qr'): ScanTarget => ({
  id,
  name,
  type,
  value: `value of ${id}`,
  createdAt: 'c',
});
const scan = (...targetIds: string[]): Challenge => ({ type: 'qr', level: 'easy', targetIds });

const kettle = code('kettle', 'Kettle');
const soap = code('soap', 'Soap', 'barcode');
const tag = code('tag', 'Fridge', 'nfc');

test('finds the codes of an alarm, and not ones that are gone', () => {
  expect(codesOf(scan('soap', 'gone'), [kettle, soap])).toEqual([soap]);
  expect(codesOf(scan('gone'), [kettle, soap])).toEqual([]);
});

test('a tag cannot be scanned with the camera', () => {
  expect(codesOf(scan('tag'), [tag])).toEqual([]);
  expect(withCode(scan(), [tag, soap]).targetIds).toEqual(['soap']);
});

test('names any code that will do', () => {
  expect(nameOf([kettle])).toBe('Kettle');
  expect(nameOf([kettle, soap])).toBe('Kettle or Soap');
});

test('there is always a code chosen, if there is one to choose', () => {
  expect(withCode(scan('soap'), [kettle, soap]).targetIds).toEqual(['soap']);
  expect(withCode(scan(), [kettle, soap]).targetIds).toEqual(['kettle']);
  expect(withCode(scan('gone'), [kettle, soap]).targetIds).toEqual(['kettle']);
  expect(withCode(scan(), []).targetIds).toEqual([]);
});

test('other challenges need no code', () => {
  const math: Challenge = { type: 'math', level: 'easy', targetIds: [] };
  expect(withCode(math, [kettle])).toBe(math);
});
