/**
 * Xcode keeps what it builds in DerivedData, outside the project, in one folder for each path it was
 * opened from. Removing a worktree leaves its folder behind, at several GB.
 */

import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

/** Removes what `findOrphans` finds, or with `dryRun` only says so */
export function removeOrphans(dryRun: boolean) {
  for (const folder of findOrphans(join(homedir(), 'Library/Developer/Xcode/DerivedData'))) {
    console.log(`${dryRun ? 'Would remove' : 'Removing'} ${basename(folder)}`);
    if (dryRun) continue;
    try {
      rmSync(folder, { recursive: true, force: true });
    } catch (error) {
      // It runs before a build, which must not fail over an old folder
      console.warn(`Could not remove ${folder}: ${error}`);
    }
  }
}

/** The build folders of this app's checkouts that are gone */
export function findOrphans(derivedData: string): string[] {
  if (!existsSync(derivedData)) return [];

  return readdirSync(derivedData)
    .filter((name) => /^Alarming(Dev)?-/.test(name))
    .map((name) => join(derivedData, name))
    .filter((folder) => {
      const checkout = checkoutOf(folder);
      // The checkout, not the workspace: a clean prebuild takes `ios` away for a while
      return checkout !== undefined && !existsSync(checkout);
    });
}

function checkoutOf(folder: string): string | undefined {
  const plist = join(folder, 'info.plist');
  if (!existsSync(plist)) return undefined;

  const workspace = /<key>WorkspacePath<\/key>\s*<string>([^<]*)<\/string>/.exec(
    readFileSync(plist, 'utf8')
  )?.[1];

  return workspace
    ?.replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .match(/^(.+)\/ios\/[^/]+$/)?.[1];
}
