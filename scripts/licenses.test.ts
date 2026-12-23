import {
  allowedLicense,
  licenseText,
  packagesInApp,
  TextCollection,
  uncoveredPods,
  type Lockfile,
} from './licenses';

const lock: Lockfile = {
  importers: {
    '.': {
      dependencies: {
        app: { version: '1.0.0(peer@2.0.0)' },
        own: { version: 'link:packages/own' },
      },
      devDependencies: { tester: { version: '9.0.0' } },
    },
    'packages/own': { dependencies: { inside: { version: '3.0.0' } } },
  },
  packages: { 'only-mac@1.0.0': { os: ['darwin'] } },
  snapshots: {
    'app@1.0.0(peer@2.0.0)': {
      dependencies: { '@scope/lib': '1.1.0', builder: '5.0.0', renamed: 'original@4.0.0' },
      optionalDependencies: { 'only-mac': '1.0.0', extra: '1.0.0' },
    },
    '@scope/lib@1.1.0': { dependencies: { app: '1.0.0(peer@2.0.0)' } },
    'builder@5.0.0': { dependencies: { 'inside-builder': '1.0.0' } },
    'inside-builder@1.0.0': {},
    'original@4.0.0': {},
    'only-mac@1.0.0': {},
    'extra@1.0.0': {},
    'inside@3.0.0': {},
    'tester@9.0.0': {},
  },
};

describe('packagesInApp', () => {
  const found = packagesInApp(lock, (name) => name === 'builder');

  it('follows dependencies, also those of our own packages, but not what only builds or tests', () => {
    expect(found.map(({ name, version }) => `${name}@${version}`).sort()).toEqual([
      '@scope/lib@1.1.0',
      'app@1.0.0',
      'extra@1.0.0',
      'inside@3.0.0',
      'original@4.0.0',
    ]);
  });

  it('knows the way to each, as pnpm installs a package next to what needs it', () => {
    const way = (name: string) => found.find((entry) => entry.name === name)?.way;
    expect(way('@scope/lib')).toEqual({ from: '.', names: ['app', '@scope/lib'] });
    expect(way('original')).toEqual({ from: '.', names: ['app', 'renamed'] });
    expect(way('inside')).toEqual({ from: 'packages/own', names: ['inside'] });
  });

  it('fails when the lock file does not know a package', () => {
    const broken = { ...lock, snapshots: {} };
    expect(() => packagesInApp(broken, () => false)).toThrow('app@1.0.0');
  });
});

describe('allowedLicense', () => {
  it.each(['MIT', 'BSD-3-Clause', '(MIT OR Apache-2.0)', 'MIT AND Apache-2.0', '(MIT OR GPL-3.0)'])(
    'takes %s',
    (license) => expect(allowedLicense('thing', license)).toBe(license.replace(/^\(|\)$/g, ''))
  );

  it.each([undefined, '', 'UNLICENSED', 'GPL-3.0', 'MIT AND GPL-3.0', 'SEE LICENSE IN x'])(
    'stops at %s, so that a person decides',
    (license) => expect(() => allowedLicense('thing', license)).toThrow('thing')
  );
});

describe('licenseText', () => {
  const standard = { MIT: 'MIT License\nCopyright (c) {holder}', 'Apache-2.0': 'Apache' };

  it('fills in who holds the copyright, without the email address', () => {
    expect(licenseText('thing', 'MIT', 'Ann Example <ann@example.com>', standard)).toBe(
      'MIT License\nCopyright (c) Ann Example'
    );
  });

  it('needs no name for a text that has none', () => {
    expect(licenseText('thing', 'Apache-2.0', undefined, standard)).toBe('Apache');
  });

  it('fails without a name or a text', () => {
    expect(() => licenseText('thing', 'MIT', undefined, standard)).toThrow('thing');
    expect(() => licenseText('thing', 'ISC', 'Ann', standard)).toThrow('thing');
  });
});

test('TextCollection keeps each text once, whatever its line ends', () => {
  const texts = new TextCollection();
  expect(texts.add('One\r\ntwo  \r\n')).toBe(0);
  expect(texts.add('Other')).toBe(1);
  expect(texts.add('\nOne\ntwo\n')).toBe(0);
  expect(texts.all).toEqual(['One\ntwo', 'Other']);
});

test('uncoveredPods finds libraries that come from neither a package nor the list', () => {
  const podfileLock = {
    PODS: [
      'Known/Core (1.0)',
      { 'FromPackage (2.0)': ['Known'] },
      'Compiled (1.0)',
      'New (3.0)',
      'Third (1.0)',
    ],
    'EXTERNAL SOURCES': {
      FromPackage: { ':path': '../node_modules/from-package/ios' },
      Compiled: { ':podspec': '../node_modules/expo-thing/ios/Compiled.podspec' },
      Third: { ':podspec': '../node_modules/react-native/third-party-podspecs/Third.podspec' },
    },
  };
  expect(uncoveredPods(podfileLock, ['Known'])).toEqual(['New', 'Third']);
});
