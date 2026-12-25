/**
 * What may be deleted without asking: only what a merged pull request shows is finished, and nobody
 * is using. Everything else is kept, with the reason.
 */

export interface Worktree {
  path: string;
  head: string;
  /** Without one when HEAD is detached */
  branch: string | undefined;
  main: boolean;
  locked: boolean;
  /** Has uncommitted or untracked files */
  changed: boolean;
  /** A program has it as its working directory */
  inUse: boolean;
}

export interface Branch {
  name: string;
  head: string;
}

/** Whether a merged pull request of `branch` has the commit `head` */
export type IsMerged = (branch: string, head: string) => boolean;

/** Why the worktree stays, or nothing when it can go */
export function keepWorktree(worktree: Worktree, isMerged: IsMerged): string | undefined {
  if (worktree.main) return 'the main checkout';
  if (worktree.locked) return 'locked';
  if (worktree.inUse) return 'a program is running in it';
  if (worktree.changed) return 'uncommitted changes';
  if (!worktree.branch) return 'no branch';
  if (!isMerged(worktree.branch, worktree.head)) return 'no merged pull request';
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

/** Reads `git worktree list --porcelain`, which puts the main checkout first */
export function parseWorktrees(list: string): Omit<Worktree, 'changed' | 'inUse'>[] {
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
