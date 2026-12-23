/** The decisions behind `task release`, kept apart from running it so they can be tested. */

export interface ReleaseState {
  /** Build and check everything, but do not sign for the App Store or upload */
  dryRun: boolean;
  branch: string;
  uncommitted: string[];
  head: string;
  remoteHead: string;
  /** Whether this version and build number were released before */
  tagExists: boolean;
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

  if (state.branch !== 'main') problems.push(`Switch to main first. This is ${state.branch}.`);
  if (state.head !== state.remoteHead) {
    problems.push('main is not the same as on GitHub. Pull or push first.');
  }
  if (state.tagExists) {
    problems.push('This commit was already released. Merge something new first.');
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

/** Tells xcodebuild to sign for the App Store and upload. */
export function exportOptions(teamId: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>${teamId}</string>
  <key>signingStyle</key><string>automatic</string>
  <key>manageAppVersionAndBuildNumber</key><false/>
  <key>uploadSymbols</key><true/>
</dict>
</plist>
`;
}
