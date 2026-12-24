/**
 * Prints the next version and tag, for the bump workflow:
 *
 *   task version:next -- --level minor --prerelease true --write
 *
 * --write also sets the version in app.json. Without it, nothing is changed.
 */

import { execFileSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

import { type Level, nextRelease } from './version';

const flag = (name: string) => {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
};

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const level = flag('--level') ?? 'none';
if (!['none', 'patch', 'minor', 'major'].includes(level)) {
  throw new Error(`--level must be none, patch, minor or major, not ${level}`);
}

const appPath = join(process.cwd(), 'app.json');
const app = JSON.parse(readFileSync(appPath, 'utf8'));

const { version, tag } = nextRelease({
  tags: git('tag', '--list').split('\n').filter(Boolean),
  appVersion: app.expo.version,
  level: level as Level,
  prerelease: (flag('--prerelease') ?? 'true') === 'true',
  branch: git('branch', '--show-current'),
});

if (process.argv.includes('--write') && app.expo.version !== version) {
  app.expo.version = version;
  writeFileSync(appPath, JSON.stringify(app, null, 2) + '\n');
}

console.log(`version=${version}`);
console.log(`tag=${tag}`);
