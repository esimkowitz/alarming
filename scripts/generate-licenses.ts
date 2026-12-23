/**
 * Writes lib/licenses.generated.ts: the sounds, fonts, packages and native libraries in the app, with
 * their licenses. The output must be the same on every computer, or `task generate:check` fails.
 */

import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'yaml';

import type { LicenseEntry } from '../lib/licenses';
import {
  allowedLicense,
  licenseText,
  packagesInApp,
  TextCollection,
  uncoveredPods,
  type FoundPackage,
} from './licenses';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEXTS_DIR = join(ROOT, 'assets/licenses/texts');
const FONTS_DIR = join(ROOT, 'assets/fonts');
const PODFILE_LOCK = join(ROOT, 'ios/Podfile.lock');
const OUTPUT_PATH = join(ROOT, 'lib/licenses.generated.ts');

const read = (...path: string[]) => readFileSync(join(...path), 'utf-8');

/**
 * Packages that only build or test the app, so neither they nor what they need is in it. Listing one
 * too many is harmless and leaving one out is not. Before adding a name here, check that it is not in
 * the sources of `expo export --source-maps`.
 */
const BUILD_TOOLS = [
  /^@babel\/(?!runtime$)/,
  /^@types\/|^@cloudflare\/workers-types$/,
  /^@expo\/(config|config-plugins|config-types|env|fingerprint|image-utils|json-file)$/,
  /^@expo\/(local-build-cache-provider|metro|metro-config|plist|require-utils|spawn-async)$/,
  /^@react-native\/(babel-preset|codegen|community-cli-plugin|gradle-plugin)$/,
  /^babel-(plugin|preset)-/,
  /^expo-modules-(autolinking|cli|macros)$/,
  /^flow-(estree|parser)$/,
  /^metro-(source-map|symbolicate)$/,
  /^(@jridgewell\/remapping|convert-source-map|hermes-compiler|react-devtools-core)$/,
  /^(tinyglobby|typescript|xml2js|yargs)$/,
  // Empty packages that only mark where a file may be used
  /^(client-only|server-only)$/,
];

/** Build tools with code in the app, and which of the packages they need have some too */
const PARTLY_IN_APP: Record<string, string[]> = {
  '@expo/cli': [],
  '@react-native/metro-config': ['@react-native/js-polyfills'],
};

/** Whose package it is, where neither a license file nor package.json says so */
const HOLDERS: [RegExp, string][] = [
  [/^@radix-ui\//, '2022 WorkOS'],
  [/^(@react-native\/.*|metro-runtime)$/, 'Meta Platforms, Inc. and affiliates.'],
];

const texts = new TextCollection();
const apache = read(ROOT, 'assets/sounds/LICENSE-Apache-2.0.txt');
const standard = {
  'Apache-2.0': apache,
  ISC: read(TEXTS_DIR, 'ISC.txt'),
  MIT: read(TEXTS_DIR, 'MIT.txt'),
};

/** Not `localeCompare`, whose order depends on the computer */
function byName(a: LicenseEntry, b: LicenseEntry): number {
  const [first, second] = [a.name.toLowerCase(), b.name.toLowerCase()];
  return first < second ? -1 : first > second ? 1 : 0;
}

interface Sound {
  title: string;
  author: string;
  source: string;
  license: string;
  url: string;
}

function soundEntries(): LicenseEntry[] {
  const { sounds } = parse(read(ROOT, 'assets/sounds/sounds.yaml')) as { sounds: Sound[] };
  const groups = new Map<string, Sound[]>();
  for (const sound of sounds) {
    const key = `${sound.author}\n${sound.license}`;
    groups.set(key, [...(groups.get(key) ?? []), sound]);
  }
  return [...groups.values()].map((group) => {
    const [{ author, source, license }] = group;
    const isApache = license === 'Apache License 2.0';
    if (!isApache && !license.startsWith('Creative Commons')) {
      throw new Error(`The sounds by ${author} have the license "${license}". Check it by hand.`);
    }
    const from = author.includes(source) ? '' : `From ${source}. `;
    return {
      name: author,
      license,
      details: [
        `${from}Changed for this app: converted, and evened out in volume.`,
        ...group.map(({ title, url }) => `${title}\n${url}`),
      ].join('\n\n'),
      texts: isApache ? [texts.add(apache)] : [],
    };
  });
}

function fontEntries(): LicenseEntry[] {
  const fonts = readdirSync(FONTS_DIR).filter((file) => file.endsWith('.ttf'));
  const families = [...new Set(fonts.map((file) => file.split('-')[0]))];
  return families.map((family) => ({
    name: family.replace(/([a-z])([A-Z])/g, '$1 $2'),
    license: 'SIL Open Font License 1.1',
    texts: [texts.add(read(FONTS_DIR, `${family}-LICENSE.txt`))],
  }));
}

/** pnpm puts what a package needs next to it, so each step starts from the last one's folder. */
function findFolder({ name, version, way }: FoundPackage): string {
  let modules = join(ROOT, way.from, 'node_modules');
  let folder = '';
  for (const step of way.names) {
    const link = join(modules, step);
    if (!existsSync(link)) throw new Error(`${name} is not installed. Run pnpm install.`);
    folder = realpathSync(link);
    modules = folder.slice(0, folder.lastIndexOf('node_modules') + 'node_modules'.length);
  }
  const installed = JSON.parse(read(folder, 'package.json')) as { version: string };
  if (installed.version !== version) {
    throw new Error(`${name} is ${installed.version}, not ${version}. Run pnpm install.`);
  }
  return folder;
}

const embeddedPods: string[] = [];

function packageEntry(found: FoundPackage): LicenseEntry {
  const { name } = found;
  const folder = findFolder(found);
  const { license: declared, author } = JSON.parse(read(folder, 'package.json'));
  const license = allowedLicense(name, declared);

  // Expo's frameworks can contain a library that is named only here
  if (existsSync(join(folder, 'spm.config.json'))) {
    const { products = [] } = JSON.parse(read(folder, 'spm.config.json'));
    for (const { spmPackages = [] } of products) {
      embeddedPods.push(...spmPackages.map((spm: { productName: string }) => spm.productName));
    }
  }

  const files = readdirSync(folder)
    .filter((file) => /^(licen[cs]e|copying|notice)/i.test(file))
    .sort();
  const holder =
    HOLDERS.find(([pattern]) => pattern.test(name))?.[1] ??
    (typeof author === 'string' ? author : author?.name);
  return {
    name,
    license,
    texts: files.length
      ? files.map((file) => texts.add(read(folder, file)))
      : [texts.add(licenseText(name, license, holder, standard))],
  };
}

function packageEntries(): LicenseEntry[] {
  const lock = parse(read(ROOT, 'pnpm-lock.yaml'));
  for (const [tool, inApp] of Object.entries(PARTLY_IN_APP)) {
    for (const key of Object.keys(lock.snapshots).filter((key) => key.startsWith(`${tool}@`))) {
      const needs = Object.entries(lock.snapshots[key].dependencies ?? {});
      lock.snapshots[key] = {
        dependencies: Object.fromEntries(needs.filter(([name]) => inApp.includes(name))),
      };
    }
  }
  const found = packagesInApp(lock, (name) => BUILD_TOOLS.some((tool) => tool.test(name)));

  // Several versions of one package are one entry
  const entries = new Map<string, LicenseEntry>();
  for (const entry of found.map(packageEntry)) {
    const known = entries.get(entry.name);
    entries.set(entry.name, {
      ...entry,
      texts: [...new Set([...(known?.texts ?? []), ...entry.texts])],
    });
  }
  return [...entries.values()].sort(byName);
}

function nativeEntries(): LicenseEntry[] {
  interface NativeLibrary extends Omit<LicenseEntry, 'texts'> {
    texts?: string[];
    pods?: string[];
  }
  const libraries = parse(read(ROOT, 'assets/licenses/native.yaml')) as NativeLibrary[];
  const pods = libraries.flatMap((library) => library.pods ?? []);

  const missing = embeddedPods.filter((pod) => !pods.includes(pod));
  if (missing.length) throw new Error(`Add to native.yaml: ${missing.join(', ')}`);
  if (existsSync(PODFILE_LOCK)) {
    const uncovered = uncoveredPods(parse(readFileSync(PODFILE_LOCK, 'utf-8')), pods);
    if (uncovered.length) console.warn(`⚠️  Not in native.yaml: ${uncovered.join(', ')}`);
  }

  return libraries
    .map(({ name, platform, license, details, texts: files = [] }) => ({
      name,
      platform,
      license,
      details: details?.trim(),
      texts: files.map((file) => texts.add(file === 'Apache-2.0' ? apache : read(TEXTS_DIR, file))),
    }))
    .sort(byName);
}

const sections = [
  { title: 'Sounds', data: soundEntries().sort(byName) },
  { title: 'Fonts', data: fontEntries().sort(byName) },
  { title: 'Packages', data: packageEntries() },
  { title: 'Native libraries', data: nativeEntries() },
];

const lines = (values: unknown[]) =>
  values.map((value) => `  ${JSON.stringify(value)},`).join('\n');
const output = `// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from sounds.yaml, the fonts, pnpm-lock.yaml and native.yaml
// Run \`task generate:licenses\` to regenerate

import type { LicenseSection } from './licenses';

export const LICENSE_SECTIONS: LicenseSection[] = [
${sections
  .map(({ title, data }) => `  { title: ${JSON.stringify(title)}, data: [\n${lines(data)}\n  ] },`)
  .join('\n')}
];

export const LICENSE_TEXTS: string[] = [
${lines(texts.all)}
];
`;

writeFileSync(OUTPUT_PATH, output);
const count = sections.reduce((sum, { data }) => sum + data.length, 0);
console.log(
  `Generated lib/licenses.generated.ts with ${count} entries and ${texts.all.length} texts`
);
