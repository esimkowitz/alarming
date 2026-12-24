import { nextRelease, parseTag } from './version';

const base = { appVersion: '1.0.0', branch: 'main' };

test('a minor prerelease starts at beta.1', () => {
  expect(nextRelease({ ...base, tags: ['v1.0.0'], level: 'minor', prerelease: true })).toEqual({
    version: '1.1.0',
    tag: 'v1.1.0-beta.1',
  });
});

test('each further beta of the same version counts on', () => {
  const tags = ['v1.0.0', 'v1.1.0-beta.1', 'v1.1.0-beta.2'];

  expect(nextRelease({ ...base, tags, level: 'minor', prerelease: true }).tag).toBe(
    'v1.1.0-beta.3'
  );
});

test('betas of other versions do not count', () => {
  const tags = ['v1.0.0', 'v1.0.1-beta.5'];

  expect(nextRelease({ ...base, tags, level: 'minor', prerelease: true }).tag).toBe(
    'v1.1.0-beta.1'
  );
});

test('a release is the bumped version, without a suffix', () => {
  expect(nextRelease({ ...base, tags: ['v1.0.0'], level: 'minor', prerelease: false })).toEqual({
    version: '1.1.0',
    tag: 'v1.1.0',
  });
});

test('versions are compared as semver, not as text', () => {
  const tags = ['v1.9.0', 'v1.10.0'];

  expect(nextRelease({ ...base, tags, level: 'patch', prerelease: false }).version).toBe('1.10.1');
});

test('the first release bumps the version in app.json', () => {
  expect(nextRelease({ ...base, tags: [], level: 'patch', prerelease: false }).version).toBe(
    '1.0.1'
  );
});

test('a release can only come from main', () => {
  expect(() =>
    nextRelease({ ...base, branch: 'feature', tags: [], level: 'patch', prerelease: false })
  ).toThrow(/main/);
});

test('a prerelease can come from any branch', () => {
  expect(
    nextRelease({ ...base, branch: 'feature', tags: [], level: 'patch', prerelease: true }).tag
  ).toBe('v1.0.1-beta.1');
});

test('tags say which version they stand for, and whether it is a prerelease', () => {
  expect(parseTag('v1.0.0-beta.1')).toEqual({ version: '1.0.0', prerelease: true });
  expect(parseTag('v1.0.0')).toEqual({ version: '1.0.0', prerelease: false });
  expect(parseTag('1.0.0')).toBeUndefined();
  expect(parseTag('v1.0.0-67')).toBeUndefined();
});
