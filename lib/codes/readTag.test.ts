import NfcManager, { NfcError } from 'react-native-nfc-manager';

import { readTag } from './readTag';

jest.mock('react-native-nfc-manager', () => {
  class NfcErrorBase extends Error {}
  class UserCancel extends NfcErrorBase {}
  class Timeout extends NfcErrorBase {}
  class UnsupportedFeature extends NfcErrorBase {}
  class SecurityViolation extends NfcErrorBase {}
  class RadioDisabled extends NfcErrorBase {}
  return {
    __esModule: true,
    default: {
      isSupported: jest.fn(),
      requestTechnology: jest.fn(),
      restartTechnologyRequestIOS: jest.fn(),
      cancelTechnologyRequest: jest.fn(),
      setAlertMessageIOS: jest.fn(),
      getTag: jest.fn(),
    },
    NfcTech: { MifareIOS: 'mifare', Iso15693IOS: 'iso15693' },
    NfcError: { UserCancel, Timeout, UnsupportedFeature, SecurityViolation, RadioDisabled },
  };
});

const nfc = jest.mocked(NfcManager);
const RIGHT = '04A2B3C4D5E680';
const WRONG = '04FFFFFFFFFF80';

/** The tags held to the phone, one after the other */
const hold = (...ids: (string | undefined)[]) =>
  ids.forEach((id) => nfc.getTag.mockResolvedValueOnce({ id } as never));

const check = jest.fn((value: string | null) => (value === RIGHT ? null : 'Not this one'));
const read = async () => {
  const result = readTag({ message: 'Hold it', foundMessage: 'Found', check });
  await jest.runAllTimersAsync();
  return result;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  check.mockImplementation((value) => (value === RIGHT ? null : 'Not this one'));
  nfc.isSupported.mockResolvedValue(true);
  nfc.setAlertMessageIOS.mockResolvedValue();
  nfc.cancelTechnologyRequest.mockResolvedValue();
});
afterEach(() => jest.useRealTimers());

test('the right tag closes the sheet', async () => {
  hold(RIGHT.toLowerCase());

  expect(await read()).toEqual({ status: 'found', value: RIGHT });
  expect(nfc.setAlertMessageIOS).toHaveBeenCalledWith('Found');
  expect(nfc.cancelTechnologyRequest).toHaveBeenCalledTimes(1);
});

test('the right tag counts even if the sheet closes at that moment', async () => {
  hold(RIGHT);
  nfc.setAlertMessageIOS.mockRejectedValue(new Error('Not even registered'));
  nfc.cancelTechnologyRequest.mockRejectedValue(new Error('Not even registered'));

  expect(await read()).toEqual({ status: 'found', value: RIGHT });
});

test('after a wrong tag the sheet stays open and says so', async () => {
  hold(WRONG, RIGHT);

  expect((await read()).status).toBe('found');
  expect(nfc.setAlertMessageIOS).toHaveBeenNthCalledWith(1, 'Not this one');
  expect(nfc.requestTechnology).toHaveBeenCalledTimes(1);
});

test('a wrong tag held to the phone for longer is one mistake', async () => {
  hold(WRONG, WRONG, WRONG, RIGHT);

  await read();
  expect(check.mock.calls).toEqual([[WRONG], [RIGHT]]);
});

test('a tag that was gone too quickly is not a mistake', async () => {
  hold(undefined, RIGHT);

  await read();
  expect(check.mock.calls).toEqual([[RIGHT]]);
});

test('something that changes its number is told apart from a tag that was gone', async () => {
  hold('08A1B2C3', RIGHT);

  await read();
  expect(check.mock.calls).toEqual([[null], [RIGHT]]);
});

test.each([
  ['Cancel', () => new NfcError.UserCancel()],
  ['a minute without a tag', () => new NfcError.Timeout()],
])('%s only closes the sheet', async (_, error) => {
  nfc.requestTechnology.mockRejectedValue(error());
  expect(await read()).toEqual({ status: 'closed' });
});

test('Cancel after a wrong tag only closes the sheet too', async () => {
  hold(WRONG);
  nfc.restartTechnologyRequestIOS.mockRejectedValue(new NfcError.UserCancel());

  expect(await read()).toEqual({ status: 'closed' });
});

test('a phone that cannot read tags says so', async () => {
  nfc.isSupported.mockResolvedValue(false);
  expect(await read()).toEqual({ status: 'unavailable' });
  expect(nfc.requestTechnology).not.toHaveBeenCalled();
});

test('a phone that may not read tags says so', async () => {
  nfc.requestTechnology.mockRejectedValue(new NfcError.SecurityViolation());
  expect(await read()).toEqual({ status: 'unavailable' });
});
