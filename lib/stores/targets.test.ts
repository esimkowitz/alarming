import { initializeDatabase } from '../db';
import { useAlarmsStore } from './alarms';
import { useTargetsStore } from './targets';

jest.mock('expo-crypto', () => ({
  randomUUID: () => process.getBuiltinModule('node:crypto').randomUUID(),
}));

const store = () => useTargetsStore.getState();

beforeAll(initializeDatabase);
beforeEach(() => {
  useAlarmsStore.setState({ alarms: [] });
  store().loadTargets();
  store().targets.forEach(({ id }) => store().deleteTarget(id));
});

/** What a fresh start of the app would find */
const saved = () => {
  store().loadTargets();
  return store().targets.map(({ name, type, value }) => ({ name, type, value }));
};

test('codes and barcodes are saved, with the spaces around their names removed', () => {
  store().createTarget(' Kettle ', 'qr', 'ALARMING-1');
  store().createTarget('Toothpaste', 'barcode', '5000159461122');
  expect(saved()).toEqual([
    { name: 'Kettle', type: 'qr', value: 'ALARMING-1' },
    { name: 'Toothpaste', type: 'barcode', value: '5000159461122' },
  ]);
});

test('renaming keeps the code, or a printed one would stop working', () => {
  const { id } = store().createTarget('Kettle', 'qr', 'ALARMING-1');
  store().updateTarget(id, { name: ' Coffee machine' });
  expect(saved()).toEqual([{ name: 'Coffee machine', type: 'qr', value: 'ALARMING-1' }]);
});

test('a code that an alarm needs cannot be deleted', () => {
  const { id } = store().createTarget('Kettle', 'qr', 'ALARMING-1');
  const uses = [{ type: 'qr', level: 'easy', targetIds: [id] }];
  useAlarmsStore.setState({ alarms: [{ label: 'Work', challenges: uses }] as never });
  expect(store().deleteTarget(id)).toBe(false);
  expect(saved()).toHaveLength(1);

  useAlarmsStore.setState({ alarms: [] });
  expect(store().deleteTarget(id)).toBe(true);
  expect(saved()).toHaveLength(0);
});
