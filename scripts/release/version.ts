/**
 * Works out the next version and tag for a bump, using the semver CLI for the arithmetic.
 * Kept apart from the command line so it can be tested. See next-version.ts.
 */

import { execFileSync } from 'child_process';
import { join } from 'path';

/** none keeps the version: for its next beta, or to release it. */
export type Level = 'none' | 'patch' | 'minor' | 'major';

/** A release tag: v1.0.0 for a release, v1.0.0-beta.1 for a prerelease. */
const TAG = /^v(\d+\.\d+\.\d+)(?:-beta\.(\d+))?$/;

/** Runs the semver CLI from node_modules, so bumps follow the same rules as npm's. */
function semver(args: string[]): string {
  return execFileSync(join(process.cwd(), 'node_modules', '.bin', 'semver'), args, {
    encoding: 'utf8',
  }).trim();
}

/** Which version a tag stands for, and whether it is a prerelease. */
export function parseTag(tag: string): { version: string; prerelease: boolean } | undefined {
  const match = TAG.exec(tag);
  return match ? { version: match[1], prerelease: match[2] !== undefined } : undefined;
}

/**
 * The build number of a commit, from its time in seconds: the date and time in UTC, such as
 * 202612252330. App Store Connect only takes a higher one than the last of the same version. The
 * number of commits is not always higher, as a beta may come from a branch that is squashed later.
 *
 * Too large for Android, which allows 2100000000.
 */
export function buildNumber(committedAt: string): string {
  return new Date(Number(committedAt) * 1000).toISOString().replace(/\D/g, '').slice(0, 12);
}

/** The build number of the commit that is checked out in `cwd` */
export function headBuildNumber(cwd: string): string {
  return buildNumber(execFileSync('git', ['log', '-1', '--format=%ct'], { cwd, encoding: 'utf8' }));
}

export interface Release {
  /** What app.json should say, such as 1.1.0. TestFlight only ever sees this. */
  version: string;
  /** The tag to create, such as v1.1.0-beta.2 or v1.1.0 */
  tag: string;
}

/**
 * The next release. It bumps the version in app.json, which the last bump set. A prerelease
 * counts its betas from 1 for that version. The number is only in the tag, because iOS does
 * not allow it in an app's version.
 */
export function nextRelease(input: {
  tags: string[];
  appVersion: string;
  level: Level;
  prerelease: boolean;
  branch: string;
}): Release {
  if (!input.prerelease && input.branch !== 'main') {
    throw new Error(`A release can only be made from main. This is ${input.branch}.`);
  }

  const version =
    input.level === 'none' ? input.appVersion : semver(['-i', input.level, input.appVersion]);

  const released = input.tags
    .filter((tag) => parseTag(tag)?.prerelease === false)
    .map((tag) => tag.slice(1));
  if (released.length > 0) {
    // The CLI prints versions in ascending order, so the last one is the latest
    const newest = semver([...released, version])
      .split('\n')
      .pop()!;
    if (released.includes(version) || newest !== version) {
      const latest = semver(released).split('\n').pop();
      throw new Error(`${latest} was already released. Pick patch, minor or major to go past it.`);
    }
  }

  if (!input.prerelease) return { version, tag: `v${version}` };

  const prefix = `v${version}-beta.`;
  const betas = input.tags
    .filter((tag) => tag.startsWith(prefix))
    .map((tag) => Number(tag.slice(prefix.length)))
    .filter(Number.isInteger);
  return { version, tag: `${prefix}${Math.max(0, ...betas) + 1}` };
}
