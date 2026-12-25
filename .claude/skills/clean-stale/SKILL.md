---
name: clean-stale
description: Remove finished worktrees, merged local branches and leftover Xcode build folders
context: fork
agent: general-purpose
model: haiku
disable-model-invocation: true
allowed-tools: Bash(task clean:stale*)
---

Clean up this repository's stale worktrees, branches and build folders.

1. Run `task clean:stale`. It only lists what it would delete.
2. If it failed, report the error and stop.
3. If it listed anything to remove, run `task clean:stale -- --apply`.
4. Report what was removed, with each branch's commit, and what was kept and why.

The script decides what is safe to delete. Never delete anything yourself: no `rm`, `git worktree remove`,
`git branch -D`, `--force` or `git push`, also not for something that was kept or that failed to delete.
