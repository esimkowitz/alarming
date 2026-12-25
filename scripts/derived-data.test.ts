import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { findOrphans } from './derived-data';

let root: string;
let derived: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'derived-data-'));
  derived = join(root, 'DerivedData');
  mkdirSync(derived);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

/** A build folder as Xcode leaves it, for the workspace at `workspace` */
function buildFolder(name: string, workspace?: string) {
  const folder = join(derived, name);
  mkdirSync(folder);
  if (workspace !== undefined) {
    writeFileSync(
      join(folder, 'info.plist'),
      `<plist version="1.0"><dict>\n\t<key>WorkspacePath</key>\n\t<string>${workspace}</string>\n</dict></plist>`
    );
  }
  return folder;
}

function checkout(name: string) {
  const path = join(root, name);
  mkdirSync(path, { recursive: true });
  return path;
}

test('finds the build folders of checkouts that are gone', () => {
  const dev = buildFolder('AlarmingDev-abc', join(root, 'gone/ios/AlarmingDev.xcworkspace'));
  const real = buildFolder('Alarming-def', join(root, 'gone/ios/Alarming.xcodeproj'));

  expect(findOrphans(derived).sort()).toEqual([real, dev].sort());
});

test('keeps a checkout that is there, even while its ios folder is not', () => {
  buildFolder('AlarmingDev-abc', join(checkout('here'), 'ios/AlarmingDev.xcworkspace'));

  expect(findOrphans(derived)).toEqual([]);
});

test('reads a path with an ampersand', () => {
  checkout('a & b');
  buildFolder('AlarmingDev-abc', join(root, 'a &amp; b/ios/AlarmingDev.xcworkspace'));

  expect(findOrphans(derived)).toEqual([]);
});

test('leaves other projects, and folders that do not say where they came from', () => {
  buildFolder('Karakeep-abc', join(root, 'gone/ios/Karakeep.xcworkspace'));
  buildFolder('AlarmingDev-noplist');
  buildFolder('AlarmingDev-odd', join(root, 'gone/AlarmingDev.xcworkspace'));
  buildFolder('ModuleCache.noindex');

  expect(findOrphans(derived)).toEqual([]);
});

test('finds nothing without a DerivedData folder', () => {
  expect(findOrphans(join(root, 'missing'))).toEqual([]);
  expect(existsSync(join(root, 'missing'))).toBe(false);
});
