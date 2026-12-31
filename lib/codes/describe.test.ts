import type { Alarm, ScanTarget } from '../types';
import { alarmsUsing, describeCode } from './describe';
import { PRINTED_PREFIX } from './printed';

const target = (type: ScanTarget['type'], value: string): ScanTarget => ({
  id: 'kettle',
  name: 'Kettle',
  type,
  value,
  createdAt: 'c',
});
const alarm = (label: string, ...targetIds: string[]) =>
  ({
    label,
    challenges: [
      { type: 'math', level: 'easy', targetIds: [] },
      { type: 'qr', level: 'easy', targetIds },
    ],
  }) as unknown as Alarm;

test.each([
  [target('qr', `${PRINTED_PREFIX}0123456789AB`), 'Code you printed'],
  [target('qr', 'https://example.com'), 'Its own code'],
  [target('barcode', '5000159461122'), 'Its own barcode'],
  [target('nfc', '04A2'), 'NFC tag'],
])('says what kind of code it is', (code, description) => {
  expect(describeCode(code, [])).toBe(description);
});

test('says which alarms use it', () => {
  const kettle = target('barcode', '1');
  const alarms = [alarm('Work', 'kettle'), alarm('Gym', 'door'), alarm('Nap', 'door', 'kettle')];
  expect(alarmsUsing(kettle, alarms).map(({ label }) => label)).toEqual(['Work', 'Nap']);
  expect(describeCode(kettle, alarms)).toBe('Its own barcode, used by Work and Nap');
});

test('calls an alarm that nobody named an alarm', () => {
  expect(describeCode(target('barcode', '1'), [alarm('', 'kettle')])).toBe(
    'Its own barcode, used by Alarm'
  );
});
