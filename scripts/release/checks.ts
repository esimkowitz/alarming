/** The decisions behind `task release`, kept apart from running it so they can be tested. */

import { parseTag } from './version';

export interface ReleaseState {
  /** Build and check everything, but do not sign for the App Store or upload */
  dryRun: boolean;
  uncommitted: string[];
  /** The release being built, such as v1.0.0-beta.1. Its tag was made by the bump workflow. */
  tag?: string;
  /** The version in app.json */
  appVersion: string;
  key: {
    id?: string;
    issuer?: string;
    path?: string;
    exists?: boolean;
    isInProject?: boolean;
  };
}

/** Everything that has to be fixed before a release can start. */
export function findProblems(state: ReleaseState): string[] {
  const problems: string[] = [];
  if (state.uncommitted.length > 0) {
    problems.push(`Commit or remove your changes first: ${state.uncommitted.join(', ')}`);
  }
  if (state.dryRun) return problems;

  const parsed = state.tag === undefined ? undefined : parseTag(state.tag);
  if (state.tag === undefined) {
    problems.push('Set RELEASE_TAG to the release being built, such as v1.0.0.');
  } else if (!parsed) {
    problems.push(`${state.tag} is not a release tag, such as v1.0.0 or v1.0.0-beta.1.`);
  } else if (parsed.version !== state.appVersion) {
    problems.push(`The tag is ${parsed.version} but app.json says ${state.appVersion}.`);
  }

  const { id, issuer, path, exists, isInProject } = state.key;
  const missing = Object.entries({ ASC_KEY_ID: id, ASC_ISSUER_ID: issuer, ASC_KEY_PATH: path })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length > 0) {
    problems.push(`Add ${missing.join(', ')} to .env.local. See "Releasing" in CONTRIBUTING.md.`);
  } else if (!exists) {
    problems.push('There is no key file at ASC_KEY_PATH.');
  } else if (isInProject) {
    problems.push('Move the key file outside the project, so it can never be committed.');
  }
  return problems;
}

export interface ArchiveInfo {
  bundleId: string;
  name: string;
  version: string;
  build: string;
  appGroups: string[];
  sounds: number;
  /** What Siri can do through Apple's `clock` schema, sorted */
  clockActions: string[];
  /** The widget extension, or null without one */
  widgets: { bundleId: string; version: string; build: string; appGroups: string[] } | null;
}

type Plugin = string | unknown[];

/** The sound files, and the old names of removed ones, which the app bundles as copies. */
export function countBundledSounds(files: number, plugins: Plugin[]): number {
  const alarm = plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-alarm');
  const { soundAliases = {} } = (alarm as [string, { soundAliases?: object }])[1];
  return files + Object.keys(soundAliases).length;
}

/** The names of the actions for Apple's `clock` schema in our Swift code, sorted. */
export function clockActionsIn(swift: string): string[] {
  const intents = swift.matchAll(/@AppIntent\(schema: \.clock\.\w+\)\s+public struct (\w+)/g);
  const names = [...intents].map(([, name]) => name).sort();
  if (names.length === 0) throw new Error('No clock actions found in the Swift code.');
  return names;
}

/** What is wrong with a finished build. The last chance to notice before Apple has it. */
export function findArchiveProblems(actual: ArchiveInfo, expected: ArchiveInfo): string[] {
  return (Object.keys(expected) as (keyof ArchiveInfo)[])
    .filter((key) => JSON.stringify(actual[key]) !== JSON.stringify(expected[key]))
    .map(
      (key) =>
        `${key} is ${JSON.stringify(actual[key])} instead of ${JSON.stringify(expected[key])}`
    );
}

/**
 * The build settings for signing by hand. A setting on the command line applies to every target,
 * so the profile is looked up by the target's name.
 */
export function signingSettings(
  teamId: string,
  identity: string,
  profiles: Record<string, string>
): string[] {
  return [
    'CODE_SIGN_STYLE=Manual',
    `DEVELOPMENT_TEAM=${teamId}`,
    `CODE_SIGN_IDENTITY=${identity}`,
    'PROVISIONING_PROFILE_SPECIFIER=$(PROFILE_$(TARGET_NAME))',
    ...Object.entries(profiles).map(([target, profile]) => `PROFILE_${target}=${profile}`),
  ];
}

/**
 * Tells xcodebuild to sign for the App Store and upload.
 *
 * @param profiles By bundle identifier
 */
export function exportOptions(
  teamId: string,
  profiles: Record<string, string>,
  identity: string
): string {
  const entries = Object.entries(profiles)
    .map(([id, profile]) => `<key>${id}</key><string>${profile}</string>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>${teamId}</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string>${identity}</string>
  <key>provisioningProfiles</key>
  <dict>${entries}</dict>
  <key>manageAppVersionAndBuildNumber</key><false/>
  <key>uploadSymbols</key><true/>
</dict>
</plist>
`;
}
