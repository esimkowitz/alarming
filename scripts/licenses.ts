/** The rules for the list of licenses. `generate-licenses.ts` reads the files and applies them. */

interface Importer {
  dependencies?: Record<string, { version: string }>;
  devDependencies?: Record<string, { version: string }>;
}

/** The parts of pnpm-lock.yaml that say which package needs which */
export interface Lockfile {
  importers: Record<string, Importer>;
  packages: Record<string, { os?: string[]; cpu?: string[]; libc?: string[] }>;
  snapshots: Record<
    string,
    { dependencies?: Record<string, string>; optionalDependencies?: Record<string, string> }
  >;
}

export interface FoundPackage {
  name: string;
  version: string;
  /** Which packages to go through, starting in a folder of ours, to find where it is installed */
  way: { from: string; names: string[] };
}

/** `@scope/name@1.0.0(peer@2.0.0)` without its peers */
function parseKey(key: string) {
  const [, name, version] = /^(@?[^@]+)@([^(]+)/.exec(key) ?? [];
  if (!name) throw new Error(`Cannot read "${key}" in the lock file`);
  return { name, version };
}

/**
 * Every package that the app needs to run. Packages for one operating system are left out: they are
 * build tools, and the list must be the same on a Mac and on Linux.
 */
export function packagesInApp(
  lock: Lockfile,
  isLeftOut: (name: string) => boolean
): FoundPackage[] {
  const found = new Map<string, FoundPackage>();

  const visit = (alias: string, reference: string, from: string, names: string[]) => {
    // Another name for a package is written as the whole key of the real one
    const key = lock.snapshots[reference] ? reference : `${alias}@${reference}`;
    const { name, version } = parseKey(key);
    if (found.has(key) || isLeftOut(name)) return;
    const { os, cpu, libc } = lock.packages[`${name}@${version}`] ?? {};
    if (os || cpu || libc) return;

    const snapshot = lock.snapshots[key];
    if (!snapshot) throw new Error(`${key} is not in the lock file`);
    const way = [...names, alias];
    found.set(key, { name, version, way: { from, names: way } });
    const needs = { ...snapshot.dependencies, ...snapshot.optionalDependencies };
    for (const [next, version] of Object.entries(needs)) visit(next, version, from, way);
  };

  const visitOurs = (folder: string) => {
    for (const [name, { version }] of Object.entries(lock.importers[folder]?.dependencies ?? {})) {
      if (version.startsWith('link:')) visitOurs(version.slice('link:'.length));
      else visit(name, version, folder, []);
    }
  };
  visitOurs('.');

  return [...found.values()];
}

/** All of these allow use in the app as long as it shows their text. */
const ALLOWED = [
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'ISC',
  'MIT',
  'Unlicense',
];

/** Its license, or an error if a person has to look at it first. */
export function allowedLicense(name: string, license: unknown): string {
  const text = typeof license === 'string' ? license.replace(/^\(|\)$/g, '') : '';
  const isAllowed = text.includes(' OR ')
    ? text.split(' OR ').some((part) => ALLOWED.includes(part))
    : text.split(' AND ').every((part) => ALLOWED.includes(part));
  if (!isAllowed) throw new Error(`${name} has the license "${text}". Check it by hand.`);
  return text;
}

/** For a package without a license file: the standard text with the name of its author. */
export function licenseText(
  name: string,
  license: string,
  holder: string | undefined,
  standard: Record<string, string>
): string {
  const text = standard[license];
  if (!text) throw new Error(`${name} has no license file, and there is no text for "${license}"`);
  if (!text.includes('{holder}')) return text;
  if (!holder) throw new Error(`${name} has no license file, and does not say whose it is`);
  return text.replace('{holder}', holder.replace(/\s*[<(].*$/, ''));
}

/** Most packages share a few texts, so each is kept once and has a number. */
export class TextCollection {
  readonly all: string[] = [];

  add(text: string): number {
    const clean = text.replace(/[^\S\n]+$/gm, '').trim();
    const known = this.all.indexOf(clean);
    return known >= 0 ? known : this.all.push(clean) - 1;
  }
}

export interface PodfileLock {
  PODS: (string | Record<string, string[]>)[];
  'EXTERNAL SOURCES': Record<string, Record<string, string>>;
}

/** Native iOS libraries that neither an npm package nor our own list covers. */
export function uncoveredPods(lock: PodfileLock, listed: string[]): string[] {
  const pods = lock.PODS.map((pod) => (typeof pod === 'string' ? pod : Object.keys(pod)[0]));
  const names = new Set(pods.map((pod) => pod.split(/[ /]/)[0]));
  return [...names].filter((name) => {
    const { ':path': path = '', ':podspec': podspec = '' } = lock['EXTERNAL SOURCES'][name] ?? {};
    const isFromPackage =
      /(node_modules|packages|build\/generated|build\/rncore-facades)\//.test(path) ||
      // React Native has podspecs for the libraries of others too
      /node_modules\/(?!.*node_modules\/|react-native\/)/.test(podspec);
    return !isFromPackage && !listed.includes(name);
  });
}
