import { exportOptions, findArchiveProblems, findProblems, type ReleaseState } from './checks';

const ready: ReleaseState = {
  dryRun: false,
  branch: 'main',
  uncommitted: [],
  head: 'abc',
  remoteHead: 'abc',
  tagExists: false,
  key: { id: 'K', issuer: 'I', path: '/keys/k.p8', exists: true, isInProject: false },
};

test('a clean, pushed main with a key can be released', () => {
  expect(findProblems(ready)).toEqual([]);
});

test.each<[string, Partial<ReleaseState>, RegExp]>([
  ['another branch', { branch: 'feature' }, /main/],
  ['uncommitted changes', { uncommitted: ['lib/a.ts'] }, /lib\/a\.ts/],
  ['commits that are not pushed', { head: 'def' }, /GitHub/],
  ['a version that is already out', { tagExists: true }, /already/],
  ['a missing setting', { key: { ...ready.key, id: undefined } }, /ASC_KEY_ID/],
  ['a missing key file', { key: { ...ready.key, exists: false } }, /ASC_KEY_PATH/],
  ['a key inside the project', { key: { ...ready.key, isInProject: true } }, /outside/],
])('refuses %s', (_name, change, message) => {
  expect(findProblems({ ...ready, ...change })).toEqual([expect.stringMatching(message)]);
});

test('every problem is listed at once', () => {
  expect(findProblems({ ...ready, branch: 'x', uncommitted: ['a'], head: 'y' })).toHaveLength(3);
});

test('a dry run needs no key and works on any branch, but still needs a commit', () => {
  const state = { ...ready, dryRun: true, branch: 'x', head: 'y', key: {} };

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

test('the export uploads to App Store Connect and leaves the build number alone', () => {
  const options = exportOptions('TEAM');

  expect(options).toContain('<key>destination</key><string>upload</string>');
  expect(options).toContain('<key>method</key><string>app-store-connect</string>');
  expect(options).toContain('<key>teamID</key><string>TEAM</string>');
  expect(options).toContain('<key>manageAppVersionAndBuildNumber</key><false/>');
});
