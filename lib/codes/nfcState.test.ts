import { Platform } from 'react-native';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

import { nfcState } from './nfcState';

jest.mock('react-native-nfc-manager', () => ({
  __esModule: true,
  NfcTech: { MifareIOS: 'mifare', NfcA: 'NfcA' },
  default: { isSupported: jest.fn(), isEnabled: jest.fn() },
}));

const nfc = jest.mocked(NfcManager);

describe.each([
  ['ios', NfcTech.MifareIOS],
  ['android', NfcTech.NfcA],
] as const)('on %s', (os, tech) => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', os);
    nfc.isSupported.mockReset().mockImplementation(async (asked) => asked === tech);
    nfc.isEnabled.mockReset().mockResolvedValue(true);
  });
  afterEach(() => jest.restoreAllMocks());

  test('a phone that can read tags is on', async () => {
    expect(await nfcState()).toBe('on');
  });

  test('a phone without NFC is missing it', async () => {
    nfc.isSupported.mockResolvedValue(false);
    expect(await nfcState()).toBe('missing');
  });
});

test('NFC can be switched off on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  nfc.isSupported.mockResolvedValue(true);
  nfc.isEnabled.mockResolvedValue(false);
  expect(await nfcState()).toBe('off');
  jest.restoreAllMocks();
});
