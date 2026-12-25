/**
 * Lists the worktrees and local branches that are finished, and the Xcode build folders left behind.
 * Only `task clean:stale -- --apply` deletes them. Branches on GitHub are never touched.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { sep } from 'node:path';

import {
  keepBranch,
  keepWorktree,
  parseStatus,
  parseWorktrees,
  type IsMerged,
  type Worktree,
} from './stale';

const apply = process.argv.includes('--apply');

function run(command: string, args: string[]) {
  return execFileSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}
const git = (...args: string[]) => run('git', args);

// Without this list nothing counts as merged, so it must not fail quietly
const pulls: { headRefName: string; headRefOid: string }[] = JSON.parse(
  run('gh', [
    ...['pr', 'list', '--state', 'merged', '--base', 'main', '--limit', '500'],
    ...['--json', 'headRefName,headRefOid'],
  ])
);

const isMerged: IsMerged = (branch, head) =>
  pulls.some(
    (pull) =>
      pull.headRefName === branch &&
      (pull.headRefOid === head ||
        // Behind what was merged. This fails too when the merged commit is not here.
        spawnSync('git', ['merge-base', '--is-ancestor', head, pull.headRefOid]).status === 0)
  );

/** The working directory of every program */
function workingDirectories() {
  const { stdout } = spawnSync('lsof', ['-a', '-d', 'cwd', '-Fn'], { encoding: 'utf8' });
  // It exits with an error over processes of other users, so only no output means it failed
  if (!stdout) throw new Error('lsof said nothing, so which worktrees are in use is unknown');
  return stdout
    .split('\n')
    .filter((line) => line.startsWith('n'))
    .map((line) => line.slice(1));
}

const directories = workingDirectories();

const worktrees: Worktree[] = parseWorktrees(git('worktree', 'list', '--porcelain'))
  .filter((worktree) => existsSync(worktree.path))
  .map((worktree) => {
    const path = realpathSync(worktree.path);
    return {
      ...worktree,
      inUse: directories.some((cwd) => cwd === path || cwd.startsWith(path + sep)),
      ...parseStatus(git('-C', worktree.path, 'status', '--porcelain', '-z', '--ignored=matching')),
    };
  });

const verb = apply ? 'Removing' : 'Would remove';
const kept: string[] = [];
const left: Worktree[] = [];

for (const worktree of worktrees) {
  const reason = keepWorktree(worktree, isMerged);
  if (reason) {
    left.push(worktree);
    if (!worktree.main) kept.push(`worktree ${worktree.path}: ${reason}`);
    continue;
  }
  console.log(`${verb} worktree ${worktree.path} (${worktree.branch})`);
  // Without --force, git refuses if something changed since it was looked at. Ignored files it
  // would delete without a word, so `keepWorktree` looks at those.
  if (apply) git('worktree', 'remove', worktree.path);
}
if (apply) git('worktree', 'prune');

const branches = git('for-each-ref', '--format=%(objectname) %(refname:short)', 'refs/heads')
  .split('\n')
  .filter(Boolean)
  .map((line) => ({ head: line.slice(0, 40), name: line.slice(41) }));

for (const branch of branches) {
  const reason = keepBranch(branch, left, isMerged);
  if (reason) {
    if (reason === 'no merged pull request') kept.push(`branch ${branch.name}: ${reason}`);
    continue;
  }
  // The commit, to bring it back with `git branch <name> <commit>`
  console.log(`${verb} branch ${branch.name} (${branch.head.slice(0, 9)})`);
  if (apply) git('branch', '-D', branch.name);
}

// After the worktrees, so that theirs are found too
spawnSync('pnpm', ['tsx', 'scripts/clean-derived.ts', ...(apply ? [] : ['--dry-run'])], {
  stdio: 'inherit',
});

console.log(kept.length ? `\nKept:\n${kept.map((line) => `  ${line}`).join('\n')}` : '');
