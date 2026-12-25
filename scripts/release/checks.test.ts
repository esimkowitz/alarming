import {
  countBundledSounds,
  exportOptions,
  findArchiveProblems,
  findProblems,
  type ReleaseState,
} from './checks';

const ready: ReleaseState = {
  dryRun: false,
  uncommitted: [],
  tag: 'v1.0.0-beta.2',
  appVersion: '1.0.0',
  key: { id: 'K', issuer: 'I', path: '/keys/k.p8', exists: true, isInProject: false },
};

test('a clean prerelease tag with a key can be released', () => {
  expect(findProblems(ready)).toEqual([]);
  expect(findProblems({ ...ready, tag: 'v1.0.0' })).toEqual([]);
});

test.each<[string, Partial<ReleaseState>, RegExp]>([
  ['no tag', { tag: undefined }, /RELEASE_TAG/],
  ['a tag that is not a release', { tag: 'v1.0' }, /not a release tag/],
  ['a tag for another version', { tag: 'v1.1.0' }, /app.json/],
  ['uncommitted changes', { uncommitted: ['lib/a.ts'] }, /lib\/a\.ts/],
  ['a missing setting', { key: { ...ready.key, id: undefined } }, /ASC_KEY_ID/],
  ['a missing key file', { key: { ...ready.key, exists: false } }, /ASC_KEY_PATH/],
  ['a key inside the project', { key: { ...ready.key, isInProject: true } }, /outside/],
])('refuses %s', (_name, change, message) => {
  expect(findProblems({ ...ready, ...change })).toEqual([expect.stringMatching(message)]);
});

test('every problem is listed at once', () => {
  expect(findProblems({ ...ready, tag: undefined, uncommitted: ['a'] })).toHaveLength(2);
});

test('a dry run needs no tag or key, but still needs a commit', () => {
  const state = { ...ready, dryRun: true, tag: undefined, key: {} };

  expect(findProblems(state)).toEqual([]);
  expect(findProblems({ ...state, uncommitted: ['a'] })).toHaveLength(1);
});

const archive = {
  bundleId: 'app.alarming',
  name: 'Alarming',
  version: '1.0.0',
  build: '87',
  appGroups: ['group.app.alarming'],
  sounds: 48,
};

test('the archive must be the app that was asked for', () => {
  expect(findArchiveProblems(archive, archive)).toEqual([]);
  expect(findArchiveProblems({ ...archive, bundleId: 'app.alarming.dev' }, archive)).toEqual([
    'bundleId is "app.alarming.dev" instead of "app.alarming"',
  ]);
  expect(findArchiveProblems({ ...archive, appGroups: [], sounds: 0 }, archive)).toHaveLength(2);
});

test('the app holds every sound file, and a copy for each old name of a removed one', () => {
  const aliases = { 'bugle.wav': 'a.wav', 'man_laughing.wav': 'a.wav', 'quest.wav': 'a.wav' };

  expect(countBundledSounds(45, ['other', ['expo-alarm', { soundAliases: aliases }]])).toBe(48);
  expect(countBundledSounds(45, [['expo-alarm', {}]])).toBe(45);
});

test('the export uploads to App Store Connect and leaves the build number alone', () => {
  const options = exportOptions(
    'TEAM',
    'Alarming App Store',
    'iPhone Distribution: Someone (TEAM)'
  );

  expect(options).toContain('<key>destination</key><string>upload</string>');
  expect(options).toContain('<key>method</key><string>app-store-connect</string>');
  expect(options).toContain('<key>teamID</key><string>TEAM</string>');
  expect(options).toContain('<key>manageAppVersionAndBuildNumber</key><false/>');
  expect(options).toContain('<key>signingStyle</key><string>manual</string>');
  expect(options).toContain('<key>app.alarming</key><string>Alarming App Store</string>');
});
