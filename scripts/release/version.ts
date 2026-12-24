/**
 * Works out the next version and tag for a bump, using the semver CLI for the arithmetic.
 * Kept apart from the command line so it can be tested. See next-version.ts.
 */

import { execFileSync } from 'child_process';
import { join } from 'path';

export type Level = 'major' | 'minor' | 'patch';

/** A release tag: v1.0.0 for a release, v1.0.0-beta.1 for a prerelease. */
const TAG = /^v(\d+\.\d+\.\d+)(?:-beta\.(\d+))?$/;
const RELEASE = /^v\d+\.\d+\.\d+$/;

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

export interface Release {
  /** What app.json should say, such as 1.1.0. TestFlight only ever sees this. */
  version: string;
  /** The tag to create, such as v1.1.0-beta.2 or v1.1.0 */
  tag: string;
}

/**
 * The next release. It bumps the latest release tag, or app.json's version when there is
 * none yet. A prerelease counts its betas from 1 for that version.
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

  const released = input.tags.filter((tag) => RELEASE.test(tag)).map((tag) => tag.slice(1));
  // The CLI prints versions in ascending order, so the last one is the latest
  const latest = released.length > 0 ? semver(released).split('\n').pop()! : input.appVersion;
  const version = semver(['-i', input.level, latest]);

  if (!input.prerelease) {
    const tag = `v${version}`;
    if (input.tags.includes(tag)) throw new Error(`${tag} was already released.`);
    return { version, tag };
  }

  const prefix = `v${version}-beta.`;
  const betas = input.tags
    .filter((tag) => tag.startsWith(prefix))
    .map((tag) => Number(tag.slice(prefix.length)))
    .filter(Number.isInteger);
  return { version, tag: `${prefix}${Math.max(0, ...betas) + 1}` };
}
