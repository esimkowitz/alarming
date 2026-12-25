import { buildNumber, nextRelease, parseTag } from './version';

const base = { appVersion: '1.0.0', branch: 'main' };

test('a minor prerelease starts at beta.1', () => {
  expect(nextRelease({ ...base, tags: ['v1.0.0'], level: 'minor', prerelease: true })).toEqual({
    version: '1.1.0',
    tag: 'v1.1.0-beta.1',
  });
});

test('no bump counts on to the next beta of the same version', () => {
  const tags = ['v1.0.0', 'v1.1.0-beta.1', 'v1.1.0-beta.2'];

  expect(
    nextRelease({ ...base, appVersion: '1.1.0', tags, level: 'none', prerelease: true })
  ).toEqual({ version: '1.1.0', tag: 'v1.1.0-beta.3' });
});

test('no bump and no prerelease releases the version that is in beta', () => {
  const tags = ['v1.0.0-beta.1'];

  expect(nextRelease({ ...base, tags, level: 'none', prerelease: false })).toEqual({
    version: '1.0.0',
    tag: 'v1.0.0',
  });
});

test('betas of other versions do not count', () => {
  const tags = ['v1.0.0', 'v1.0.1-beta.5'];

  expect(nextRelease({ ...base, tags, level: 'minor', prerelease: true }).tag).toBe(
    'v1.1.0-beta.1'
  );
});

test('a bump moves on from the version in app.json, even one still in beta', () => {
  const tags = ['v1.0.0', 'v1.1.0-beta.1'];

  expect(
    nextRelease({ ...base, appVersion: '1.1.0', tags, level: 'patch', prerelease: true }).tag
  ).toBe('v1.1.1-beta.1');
});

test('there is nothing more to make of a version that was released', () => {
  const input = { ...base, tags: ['v1.0.0'], level: 'none' as const };

  expect(() => nextRelease({ ...input, prerelease: true })).toThrow(/patch, minor or major/);
  expect(() => nextRelease({ ...input, prerelease: false })).toThrow(/patch, minor or major/);
});

test('versions cannot go back, and are compared as semver, not as text', () => {
  const tags = ['v1.9.0', 'v1.10.0'];

  expect(() =>
    nextRelease({ ...base, appVersion: '1.9.0', tags, level: 'patch', prerelease: false })
  ).toThrow(/1\.10\.0/);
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

test('a later commit has a higher build number, however many commits came before it', () => {
  const onBranch = buildNumber('1798241400');
  const squashedIntoMain = buildNumber('1798241460');

  expect(onBranch).toBe('29970690');
  expect(Number(squashedIntoMain)).toBeGreaterThan(Number(onBranch));
});

test('Android takes the build number too', () => {
  const in2100 = String(Date.UTC(2100, 0) / 1000);

  expect(Number(buildNumber(in2100))).toBeLessThan(2_100_000_000);
});
