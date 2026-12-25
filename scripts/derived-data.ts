/**
 * Xcode keeps what it builds in DerivedData, outside the project, in one folder for each path it was
 * opened from. Removing a worktree leaves its folder behind, at several GB.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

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
