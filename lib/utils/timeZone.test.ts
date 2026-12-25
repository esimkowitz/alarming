import { reloadAppAsync } from 'expo';

import { followTimeZone } from './timeZone';

jest.mock('expo', () => ({ reloadAppAsync: jest.fn() }));

const moveTo = (timeZone: string) =>
  jest
    .spyOn(Intl, 'DateTimeFormat')
    .mockReturnValue({ resolvedOptions: () => ({ timeZone }) } as Intl.DateTimeFormat);

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(reloadAppAsync).mockClear();
});

test('nothing happens in the same time zone', async () => {
  await followTimeZone('/');
  expect(reloadAppAsync).not.toHaveBeenCalled();
});

test('the app starts again in another time zone, also while an alarm rings', async () => {
  moveTo('Pacific/Chatham');
  await followTimeZone('/');
  await followTimeZone('/ringing/1');
  expect(reloadAppAsync).toHaveBeenCalledTimes(2);
});

test('nothing unsaved is lost', async () => {
  moveTo('Pacific/Chatham');
  for (const page of ['/alarm/new', '/alarm/1', '/code/name', '/challenge']) {
    await followTimeZone(page);
  }
  expect(reloadAppAsync).not.toHaveBeenCalled();
});
