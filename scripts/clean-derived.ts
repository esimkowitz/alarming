/** Removes the Xcode build folders of deleted worktrees (task clean:derived -- --dry-run) */

import { rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

import { findOrphans } from './derived-data';

const dryRun = process.argv.includes('--dry-run');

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
