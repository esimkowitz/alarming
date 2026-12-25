/**
 * What may be deleted without asking: only what a merged pull request shows is finished, and nobody
 * is using. Everything else is kept, with the reason.
 */

import { basename } from 'node:path';

export interface Worktree {
  path: string;
  head: string;
  /** Without one when HEAD is detached */
  branch: string | undefined;
  main: boolean;
  locked: boolean;
  /** Has uncommitted or untracked files */
  changed: boolean;
  /** Files and folders that git ignores, and would delete along with the worktree */
  ignored: string[];
  /** A program has it as its working directory */
  inUse: boolean;
}

export interface Branch {
  name: string;
  head: string;
}

/** Whether a merged pull request of `branch` has the commit `head` */
export type IsMerged = (branch: string, head: string) => boolean;

/** Ignored files that a command makes again. Any other may be the only copy. */
const MADE_AGAIN = new Set([
  ...[
    'node_modules',
    'ios',
    'android',
    'dist',
    'web-build',
    'build',
    '.build',
    '.gradle',
    '.kotlin',
  ],
  ...['.expo', 'expo-env.d.ts', '.task', '.cloudflare', 'Assets.xcassets', '.DS_Store'],
]);

/** Why the worktree stays, or nothing when it can go */
export function keepWorktree(worktree: Worktree, isMerged: IsMerged): string | undefined {
  if (worktree.main) return 'the main checkout';
  if (worktree.locked) return 'locked';
  if (worktree.inUse) return 'a program is running in it';
  if (worktree.changed) return 'uncommitted changes';
  if (!worktree.branch) return 'no branch';
  if (!isMerged(worktree.branch, worktree.head)) return 'no merged pull request';
  const only = worktree.ignored.filter((path) => !MADE_AGAIN.has(basename(path)));
  if (only.length > 0) return `files that git ignores: ${only.join(', ')}`;
  return undefined;
}

/** Why the branch stays, or nothing when it can go */
export function keepBranch(
  branch: Branch,
  worktrees: Pick<Worktree, 'branch'>[],
  isMerged: IsMerged
): string | undefined {
  if (branch.name === 'main') return 'main';
  if (worktrees.some((worktree) => worktree.branch === branch.name)) return 'checked out';
  if (!isMerged(branch.name, branch.head)) return 'no merged pull request';
  return undefined;
}

/** Reads `git status --porcelain -z --ignored=matching` */
export function parseStatus(status: string): Pick<Worktree, 'changed' | 'ignored'> {
  const entries = status.split('\0').filter(Boolean);
  const ignored = entries.filter((entry) => entry.startsWith('!! '));
  return {
    changed: ignored.length < entries.length,
    ignored: ignored.map((entry) => entry.slice(3)),
  };
}

/** Reads `git worktree list --porcelain`, which puts the main checkout first */
export function parseWorktrees(list: string): Omit<Worktree, 'changed' | 'ignored' | 'inUse'>[] {
  return list
    .split('\n\n')
    .filter(Boolean)
    .map((block, index) => {
      const lines = block.split('\n');
      const value = (key: string) =>
        lines.find((line) => line.startsWith(`${key} `))?.slice(key.length + 1);

      return {
        path: value('worktree') ?? '',
        head: value('HEAD') ?? '',
        branch: value('branch')?.replace('refs/heads/', ''),
        main: index === 0,
        locked: lines.some((line) => line === 'locked' || line.startsWith('locked ')),
      };
    });
}
