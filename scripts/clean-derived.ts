/** Removes the Xcode build folders of deleted worktrees (task clean:derived -- --dry-run) */

import { removeOrphans } from './derived-data';

removeOrphans(process.argv.includes('--dry-run'));
