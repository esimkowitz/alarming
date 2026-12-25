/**
 * Builds the real app from a clean copy of the last commit and uploads it to TestFlight.
 *
 * The release workflow runs this with RELEASE_TAG set to the release being published. The
 * bump workflow made that tag, so this script no longer tags anything.
 * Run `task release -- --dry-run` to stop before signing for the App Store. See "Releasing" in
 * CONTRIBUTING.md.
 */

import { execFileSync, spawn } from 'child_process';
import {
  appendFileSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { homedir, tmpdir } from 'os';
import { basename, dirname, join, resolve, sep } from 'path';
import { fileURLToPath } from 'url';

import {
  clockActionsIn,
  countBundledSounds,
  exportOptions,
  findArchiveProblems,
  findProblems,
  signingSettings,
  type ArchiveInfo,
} from './checks';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHECKS = ['typecheck', 'lint', 'format:check', 'test', 'test:swift', 'doctor'];

const RELEASE_TAG = process.env.RELEASE_TAG;
const ASC_KEY_ID = process.env.ASC_KEY_ID;
const ASC_ISSUER_ID = process.env.ASC_ISSUER_ID;
const ASC_KEY_PATH = process.env.ASC_KEY_PATH;

// Everything started from here gets no hint of the key, except for signing and uploading
const env = { ...process.env };
delete env.ASC_KEY_ID;
delete env.ASC_ISSUER_ID;
delete env.ASC_KEY_PATH;

const dryRun = process.argv.includes('--dry-run');
const keyPath = ASC_KEY_PATH?.replace(/^~(?=\/)/, homedir());

const read = (command: string, ...args: string[]) =>
  execFileSync(command, args, { cwd: ROOT, encoding: 'utf8' }).trim();
const git = (...args: string[]) => read('git', ...args);

/** A reason to stop that the reader can act on, as opposed to a bug in this script. */
class Stopped extends Error {}

const list = (title: string, items: string[]) =>
  `${title}\n${items.map((item) => `  - ${item}`).join('\n')}`;

/** Runs a command quietly. Its output goes to a log, which is only shown if it fails. */
async function step(name: string, log: string, cwd: string, command: string, args: string[]) {
  const started = Date.now();
  const code = await new Promise<number | null>((done, fail) => {
    const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (data) => appendFileSync(log, data));
    child.stderr.on('data', (data) => appendFileSync(log, data));
    child.on('error', fail);
    child.on('close', done);
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  if (code === 0) {
    console.log(`  ✓ ${name} (${seconds}s)`);
    return;
  }
  const lines = readFileSync(log, 'utf8').split('\n').filter(Boolean);
  const errors = lines.filter((line) => /error|✕|✘|●/i.test(line));
  const shown = (errors.length > 0 ? errors : lines).slice(-15).join('\n');
  throw new Stopped(`${name} failed. The full log is ${log}\n\n${shown}`);
}

/** Runs steps side by side and lets them all finish, to report every failure at once. */
async function together(steps: Promise<void>[]) {
  const failures = (await Promise.allSettled(steps))
    .filter((result) => result.status === 'rejected')
    .map(({ reason }) => reason);
  const bug = failures.find((reason) => !(reason instanceof Stopped));
  if (bug) throw bug;
  if (failures.length > 0) throw new Stopped(failures.map(({ message }) => message).join('\n\n'));
}

/** The identity, version and App Groups that a built app or extension really has. */
function identityOf(bundle: string) {
  const plist = JSON.parse(
    read('plutil', '-convert', 'json', '-o', '-', join(bundle, 'Info.plist'))
  ) as Record<string, string>;
  const entitlements = join(dirname(bundle), 'entitlements.plist');
  execFileSync('codesign', ['-d', '--entitlements', entitlements, '--xml', bundle], {
    stdio: 'ignore',
  });
  const groups = JSON.parse(read('plutil', '-convert', 'json', '-o', '-', entitlements))[
    'com.apple.security.application-groups'
  ];
  rmSync(entitlements);
  return {
    name: plist.CFBundleDisplayName,
    bundleId: plist.CFBundleIdentifier,
    version: plist.CFBundleShortVersionString,
    build: plist.CFBundleVersion,
    appGroups: (groups ?? []) as string[],
  };
}

/** The actions for Apple's `clock` schema that iOS will find in a built app. */
function clockActionsOf(app: string): string[] {
  const metadata = join(app, 'Metadata.appintents', 'extract.actionsdata');
  if (!existsSync(metadata)) return [];
  const { actions } = JSON.parse(readFileSync(metadata, 'utf8')) as { actions: object };
  return Object.keys(actions)
    .filter((name) => name.startsWith('Clock'))
    .sort();
}

/** Reads what was really built, rather than what was asked for. */
function inspect(app: string): ArchiveInfo {
  const { name, bundleId, version, build, appGroups } = identityOf(app);
  const extension = join(app, 'PlugIns', 'widgets.appex');
  let widgets: ArchiveInfo['widgets'] = null;
  if (existsSync(extension)) {
    const found = identityOf(extension);
    widgets = {
      bundleId: found.bundleId,
      version: found.version,
      build: found.build,
      appGroups: found.appGroups,
    };
  }
  return {
    bundleId,
    name,
    version,
    build,
    appGroups,
    sounds: readdirSync(app).filter((file) => file.endsWith('.wav')).length,
    clockActions: clockActionsOf(app),
    widgets,
  };
}

async function release() {
  const { expo } = JSON.parse(git('show', 'HEAD:app.json'));
  const head = git('rev-parse', 'HEAD');
  // Goes up with every commit, and says which commit a build came from
  const build = git('rev-list', '--count', 'HEAD');
  const keyExists = keyPath !== undefined && existsSync(keyPath);

  const problems = findProblems({
    dryRun,
    tag: RELEASE_TAG,
    appVersion: expo.version,
    uncommitted: git('status', '--porcelain')
      .split('\n')
      .filter(Boolean)
      .map((line) => line.trim().replace(/^\S+\s+/, '')),
    key: {
      id: ASC_KEY_ID,
      issuer: ASC_ISSUER_ID,
      path: keyPath,
      exists: keyExists,
      isInProject: keyExists && realpathSync(keyPath).startsWith(realpathSync(ROOT) + sep),
    },
  });
  if (problems.length > 0) throw new Stopped(list('Not ready to release:', problems));

  const work = mkdtempSync(join(tmpdir(), 'alarming-release-'));
  try {
    await buildAndUpload(work, expo, head, build);
  } catch (error) {
    // Keep only the logs. The rest is several gigabytes.
    for (const name of readdirSync(work).filter((file) => !file.endsWith('.log'))) {
      rmSync(join(work, name), { recursive: true });
    }
    throw error;
  }
  rmSync(work, { recursive: true });

  if (dryRun) {
    console.log('\nReady to upload. Set RELEASE_TAG and run it without --dry-run.');
    return;
  }
  console.log(`\nUploaded ${RELEASE_TAG}. TestFlight shows it once Apple has processed it.`);
}

interface AppConfig {
  name: string;
  version: string;
  ios: { bundleIdentifier: string; appleTeamId: string };
  plugins: (string | unknown[])[];
}

async function buildAndUpload(work: string, expo: AppConfig, head: string, build: string) {
  const copy = join(work, 'alarming');
  const log = (name: string) => join(work, `${name.replace(/\W+/g, '-')}.log`);
  console.log(`${expo.name} ${expo.version} (${build})${dryRun ? ', dry run' : ''}`);

  await step('Copy the last commit', log('clone'), ROOT, 'git', ['clone', '-q', ROOT, copy]);
  await step('Check out that commit', log('checkout'), copy, 'git', ['checkout', '-q', head]);
  await step('Install packages', log('install'), copy, 'pnpm', ['install', '--frozen-lockfile']);
  // Rewrites files in place, so it cannot run next to the others
  await step('generate:check', log('generate'), copy, 'task', ['generate:check']);
  await together(CHECKS.map((name) => step(name, log(name), copy, 'task', [name])));

  Object.assign(env, { APP_VARIANT: 'production', BUILD_NUMBER: build, CI: '1' });
  env.LANG = 'en_US.UTF-8'; // CocoaPods needs it
  await step('Create the Xcode project', log('prebuild'), copy, 'pnpm', [
    ...['expo', 'prebuild', '--platform', 'ios', '--clean'],
  ]);

  const signIn = dryRun
    ? []
    : [
        // The certificate and profile are installed already, so Xcode needs no Admin access
        ...['-authenticationKeyPath', keyPath!],
        ...['-authenticationKeyID', ASC_KEY_ID!],
        ...['-authenticationKeyIssuerID', ASC_ISSUER_ID!],
      ];
  // Set by the release workflow, from the certificate and profile it installed. Xcode cannot
  // pick a profile itself without asking Apple, so the signing is spelled out here.
  const profile = process.env.PROVISIONING_PROFILE_NAME;
  const widgetsProfile = process.env.WIDGETS_PROFILE_NAME;
  const identity = process.env.SIGNING_IDENTITY;
  if (!dryRun && (!profile || !widgetsProfile || !identity)) {
    throw new Stopped(
      'Set PROVISIONING_PROFILE_NAME, WIDGETS_PROFILE_NAME and SIGNING_IDENTITY to sign the build.'
    );
  }
  const workspace = globSync(join(copy, 'ios', '*.xcworkspace'))[0];
  const target = basename(workspace, '.xcworkspace');
  const signing = dryRun
    ? []
    : signingSettings(expo.ios.appleTeamId, identity!, {
        [target]: profile!,
        widgets: widgetsProfile!,
      });
  const archive = join(work, `${expo.name} ${expo.version} (${build}).xcarchive`);
  await step('Build', log('build'), copy, 'xcodebuild', [
    ...['-workspace', workspace, '-scheme', target],
    ...['-configuration', 'Release', '-destination', 'generic/platform=iOS'],
    ...['-derivedDataPath', join(work, 'derived'), '-archivePath', archive],
    ...signIn,
    'archive',
    ...signing,
  ]);

  const app = globSync(join(archive, 'Products', 'Applications', '*.app'))[0];
  const mistakes = findArchiveProblems(inspect(app), {
    bundleId: expo.ios.bundleIdentifier,
    name: expo.name,
    version: expo.version,
    build,
    appGroups: [`group.${expo.ios.bundleIdentifier}`],
    sounds: countBundledSounds(
      globSync(join(copy, 'assets', 'sounds', '*.wav')).length,
      expo.plugins
    ),
    clockActions: clockActionsIn(
      readFileSync(join(copy, 'packages', 'expo-alarm', 'ios', 'ClockIntents.swift'), 'utf8')
    ),
    widgets: {
      bundleId: `${expo.ios.bundleIdentifier}.widget`,
      version: expo.version,
      build,
      appGroups: [`group.${expo.ios.bundleIdentifier}`],
    },
  });
  if (mistakes.length > 0) throw new Stopped(list('The wrong app was built:', mistakes));
  console.log('  ✓ It is the right app');

  if (dryRun) return;

  const options = join(work, 'ExportOptions.plist');
  const profiles = {
    [expo.ios.bundleIdentifier]: profile!,
    [`${expo.ios.bundleIdentifier}.widget`]: widgetsProfile!,
  };
  writeFileSync(options, exportOptions(expo.ios.appleTeamId, profiles, identity!));
  await step('Sign and upload to TestFlight', log('upload'), copy, 'xcodebuild', [
    ...['-exportArchive', '-archivePath', archive, '-exportOptionsPlist', options],
    ...['-exportPath', join(work, 'export'), ...signIn],
  ]);

  // Where Xcode's Organizer looks. It is needed to read crash reports.
  const day = new Date().toLocaleDateString('en-CA');
  const archives = join(homedir(), 'Library', 'Developer', 'Xcode', 'Archives', day);
  mkdirSync(archives, { recursive: true });
  execFileSync('mv', [archive, archives]);
}

release().catch((error) => {
  console.error(error instanceof Stopped ? `\n✕ ${error.message}` : error);
  process.exit(1);
});
