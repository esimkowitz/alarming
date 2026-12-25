import { keepBranch, keepWorktree, parseStatus, parseWorktrees, type Worktree } from './stale';

const done: Worktree = {
  path: '/repo/.claude/worktrees/done',
  head: 'aaa',
  branch: 'done',
  main: false,
  locked: false,
  changed: false,
  ignored: [],
  inUse: false,
};

const merged = (branch: string, head: string) => branch === 'done' && head === 'aaa';

test('removes a clean, idle worktree whose pull request was merged', () => {
  expect(keepWorktree(done, merged)).toBeUndefined();
});

test.each<[string, Partial<Worktree>]>([
  ['the main checkout', { main: true }],
  ['locked', { locked: true }],
  ['a program is running in it', { inUse: true }],
  ['uncommitted changes', { changed: true }],
  ['no branch', { branch: undefined }],
  ['no merged pull request', { head: 'bbb' }],
])('keeps a worktree: %s', (reason, difference) => {
  expect(keepWorktree({ ...done, ...difference }, merged)).toBe(reason);
});

test('keeps a worktree with ignored files that only exist there', () => {
  const ignored = ['node_modules/', '.aicontext/', '.env.local'];

  expect(keepWorktree({ ...done, ignored }, merged)).toBe(
    'files that git ignores: .aicontext/, .env.local'
  );
});

test('removes a worktree whose ignored files can all be made again', () => {
  const ignored = [
    'node_modules/',
    'site/node_modules/',
    'ios/',
    'android/',
    '.expo/',
    '.task/',
    'expo-env.d.ts',
    'packages/expo-alarm/.build/',
    'packages/expo-alarm/android/build/',
    'targets/widgets/Assets.xcassets/',
    'assets/.DS_Store',
  ];

  expect(keepWorktree({ ...done, ignored }, merged)).toBeUndefined();
});

test('tells changes from ignored files, also with a space in the name', () => {
  expect(parseStatus('!! node_modules/\0!! my plan.md\0')).toEqual({
    changed: false,
    ignored: ['node_modules/', 'my plan.md'],
  });
  expect(parseStatus(' M app.json\0?? new.ts\0')).toEqual({ changed: true, ignored: [] });
  expect(parseStatus('')).toEqual({ changed: false, ignored: [] });
});

test('removes a merged branch that no worktree has checked out', () => {
  expect(keepBranch({ name: 'done', head: 'aaa' }, [], merged)).toBeUndefined();
});

test('keeps main, checked out branches and unmerged ones', () => {
  expect(keepBranch({ name: 'main', head: 'aaa' }, [], () => true)).toBe('main');
  expect(keepBranch({ name: 'done', head: 'aaa' }, [done], merged)).toBe('checked out');
  expect(keepBranch({ name: 'new', head: 'aaa' }, [], merged)).toBe('no merged pull request');
});

test('reads the list of worktrees', () => {
  const list = [
    'worktree /repo\nHEAD 111\nbranch refs/heads/main',
    'worktree /repo/a b\nHEAD 222\nbranch refs/heads/feature/x\nlocked by a session',
    'worktree /repo/c\nHEAD 333\ndetached',
  ].join('\n\n');

  expect(parseWorktrees(`${list}\n\n`)).toEqual([
    { path: '/repo', head: '111', branch: 'main', main: true, locked: false },
    { path: '/repo/a b', head: '222', branch: 'feature/x', main: false, locked: true },
    { path: '/repo/c', head: '333', branch: undefined, main: false, locked: false },
  ]);
});
