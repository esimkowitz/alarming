import type { Challenge, ScanTarget } from '../types';
import { codesFor, codesOf, lacksCode, nameOf, withCode } from './scan';

const code = (id: string, name: string, type: ScanTarget['type'] = 'qr'): ScanTarget => ({
  id,
  name,
  type,
  value: `value of ${id}`,
  createdAt: 'c',
});
const scan = (...targetIds: string[]): Challenge => ({ type: 'qr', level: 'easy', targetIds });

const tap = (...targetIds: string[]): Challenge => ({ type: 'nfc', level: 'easy', targetIds });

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

test('a code cannot be tapped', () => {
  expect(codesFor('nfc', [kettle, soap, tag])).toEqual([tag]);
  expect(codesOf(tap('kettle', 'tag'), [kettle, tag])).toEqual([tag]);
  expect(withCode(tap(), [kettle, tag]).targetIds).toEqual(['tag']);
  expect(withCode(tap(), [kettle]).targetIds).toEqual([]);
});

test('an alarm cannot be saved while there is nothing to find', () => {
  expect(lacksCode(tap(), [tag])).toBe(true);
  expect(lacksCode(tap('gone'), [tag])).toBe(true);
  expect(lacksCode(scan('tag'), [tag])).toBe(true);
  expect(lacksCode(tap('tag'), [tag])).toBe(false);
  expect(lacksCode({ type: 'math', level: 'easy', targetIds: [] }, [])).toBe(false);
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
