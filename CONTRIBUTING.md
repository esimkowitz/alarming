# Contributing

## Licensing of Contributions

By submitting a contribution, you agree to license it under `AGPL-3.0-only` ([LICENSE](LICENSE)) with
the [App Store exception](APP-STORE-EXCEPTION.md), and you confirm that you have the right to do so.
You keep the copyright. If you add code or files that someone else made, say where they came from and
what their license is.

## Prerequisites

- **Node.js** 24 or later
- **pnpm** 10+ (installed via Corepack)
- **Xcode** 27+ (for iOS development, macOS only)
- **Android Studio** with Android SDK (for Android development)
- **[Task](https://taskfile.dev)** to run project commands

The app needs a native build, so it does not run in Expo Go.

## Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/alarming.git
   cd alarming
   ```

2. Enable Corepack to use the correct pnpm version:

   ```bash
   corepack enable
   ```

3. Install dependencies:

   ```bash
   pnpm install
   ```

4. If you build for Android and `JAVA_HOME` isn't set, create a `.env.local` file with the path to
   Android Studio's Java:

   ```bash
   JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   ```

## Running on Devices

### iOS Simulator

```bash
task ios
```

### iOS Physical Device

```bash
task ios:device
```

You'll need an Apple Developer account configured in Xcode for device signing.

### Android Emulator

```bash
task android
```

Make sure you have an emulator set up in Android Studio's AVD Manager.

### Android Physical Device

```bash
task android:device
```

Enable Developer Options and USB Debugging on your device, then connect via USB.

## Two Apps

Local builds are a separate app, **Alarming Dev**, with an orange icon (`app.alarming.dev`). It sits
next to the real Alarming and shares nothing with it, so testing never touches your real alarms.
Only `task release` builds the real one. [app.config.ts](app.config.ts) makes the difference;
[app.json](app.json) describes the real app.

If a task says the `ios` or `android` folder would replace the real app, the folder is from before
this split. Run the same task with `:clean` once.

## Releasing

Releases are made by two workflows. Nobody uploads from their own machine.

1. **Bump** (Actions > Bump version > Run workflow). Choose none, patch, minor or major, and whether
   it is a prerelease (checked by default). It works out the next version from the one in `app.json`
   with the semver CLI, commits it, tags the commit and creates a **draft** release. The commit is
   made through the GitHub API, so GitHub signs it.
   - patch, minor or major with prerelease checked starts a new version: `v1.1.0-beta.1`.
   - none with prerelease checked makes the next beta of it: `v1.1.0-beta.2`.
   - none with prerelease unchecked releases the version that was in beta: `v1.1.0`.
   - A prerelease can be run from any branch. Its tag looks like `v1.1.0-beta.1`.
   - A release can only be run from `main`. Its tag looks like `v1.1.0`.
2. **Release** starts when you publish the draft on GitHub. It runs the CI checks, builds the app
   and uploads it to TestFlight. A release (not a prerelease) then waits for your approval in the
   `production` environment and submits the build for App Store review.

The version is the same in the tag, the GitHub release title and `app.json`. The build number is the
date and time of the commit in UTC, such as `202612252330`, so it goes up by itself, also for a beta
from a branch. Android will need another one, as it allows no number that large.
TestFlight and the App Store only ever see the version and build, so the `-beta.N` part only shows in
GitHub and in TestFlight's notes.

`task version:next -- --level minor --prerelease true` shows the next version without changing
anything. Add `--write` to set it in `app.json`.

**Set up once:**

1. In [App Store Connect](https://appstoreconnect.apple.com), create the app with the bundle ID
   `app.alarming`, and finish its listing before the first release is submitted.
2. Under Users and Access > Integrations, create a team API key with the App Manager role. It uploads
   builds and submits them for review. Download the key file. Apple only offers it once.
3. Create a GitHub App with Contents read and write permission, install it on this repository, and
   generate a private key. Store its Client ID (starts with `Iv`) as the repository variable
   `APP_CLIENT_ID`, and its private key as
   the secret `APP_PRIVATE_KEY` in both the `prerelease` and `release` environments (not at the
   repository level, or any branch could read it).
4. Create a `release` environment that only deploys from `main`, and a `production` environment with
   yourself as a required reviewer.
5. Add the App Store Connect and signing secrets to the repository: `ASC_KEY_ID`, `ASC_ISSUER_ID`,
   `ASC_KEY_P8` (the key file, base64), `IOS_DIST_P12` (the distribution certificate, base64),
   `IOS_DIST_P12_PASSWORD`, `IOS_PROFILE` (the App Store profile for `app.alarming`, base64) and
   `IOS_WIDGETS_PROFILE` (the one for `app.alarming.widget`). For example:

   ```bash
   base64 -i ~/.appstoreconnect/AuthKey_XXXXXXXXXX.p8 | gh secret set ASC_KEY_P8
   ```

6. In the [developer portal](https://developer.apple.com/account/resources/identifiers/list), turn on
   NFC Tag Reading for `app.alarming`. That makes its App Store profile invalid, so generate and
   download it again before setting `IOS_PROFILE`.

   `app.alarming.dev` needs it too, or `task ios:device` stops at signing. Xcode can turn it on and
   update the profile, but only when asked. Do this once, with your iPhone's ID from
   `xcrun devicectl list devices`:

   ```bash
   xcodebuild -workspace ios/AlarmingDev.xcworkspace -scheme AlarmingDev \
     -destination id=<iPhone ID> -allowProvisioningUpdates build
   ```

7. The widgets are an extension with its own bundle ID. Register `app.alarming.widget` with the
   App Groups capability and `group.app.alarming`, create its App Store profile, and set it as
   `IOS_WIDGETS_PROFILE`.

   For `task ios:device`, Xcode can register `app.alarming.dev.widget` itself, with the command
   above.

The key can publish the app, so treat it like a password. Keep the file outside this project.

To upload from your own machine, which is only for emergencies, set `RELEASE_TAG` to a release
tag that matches `app.json`:

```bash
RELEASE_TAG=v1.0.0 task release
```

To try everything except signing for the App Store and uploading, on any branch:

```bash
task release -- --dry-run
```

## Project Structure

```
app/                    # Expo Router screens
├── (tabs)/             # Tab navigation (alarms, settings with its codes and tags)
├── alarm/              # Alarm creation and editing
├── code/               # Adding a code to scan
└── (session)/          # Shown because of an alarm: ringing, challenges, wake-up check

components/             # Reusable React components

lib/
├── db/                 # Database schema and initialization
│   ├── schema.ts       # Drizzle ORM table definitions
│   └── index.ts        # DB connection setup
├── stores/             # Zustand state stores
│   ├── alarms.ts       # Alarm CRUD operations
│   ├── targets.ts      # Scan target management
│   ├── settings.ts     # App preferences
│   └── activeAlarm.ts  # Runtime alarm state
└── types.ts            # Shared TypeScript types

assets/
├── sounds/             # Bundled alarm tones
└── images/             # App icons and splash screens
```

## Database

The app uses SQLite via expo-sqlite with Drizzle ORM for type-safe queries.

Schema is defined in [lib/db/schema.ts](lib/db/schema.ts):

- `alarms` — alarm configuration (time, sound, challenge settings, etc.)
- `scan_targets` — registered QR codes and NFC tags
- `wake_events` — finished wake-ups, for the streak and history
- `settings` — key-value store for app preferences

Migrations in `lib/db/migrations` run automatically on app startup. After changing the schema, run
`task db:migration -- --name <name>` and commit the generated files.

## State Management

Zustand stores in `lib/stores/` handle all state. Each store syncs with the database:

- **useAlarmsStore** — load, create, update, delete alarms
- **useTargetsStore** — manage scan targets
- **useSettingsStore** — app-wide defaults
- **useActiveAlarmStore** — tracks the currently ringing alarm

## Adding a New Screen

1. Create a new file in `app/` following Expo Router conventions
2. The file path becomes the route (e.g., `app/foo/bar.tsx` → `/foo/bar`)
3. Use `Stack.Screen` options in `_layout.tsx` files to configure headers

## Adding a New Challenge Type

1. Add the new type to `ChallengeType` in `lib/types.ts`
2. Write a component in `components/challenges/` that calls `onStep` each time something is right. The
   frame around it counts, gives more time and moves on.
3. Register it in `components/challenges/index.ts` with its number of steps
4. Offer it in `app/alarm/challenges.tsx`, describe it and its levels in `lib/challenges/info.ts`, name it
   in `ChallengeTile`, and give it a `ChallengeIcon` and its colors in `Colors.challenges`
5. Keep its rules in `lib/challenges/`, without React, and test them there

## Code Style

- TypeScript strict mode is enabled
- Use the `@/` path alias for imports from the project root
- Follow existing patterns in the codebase
- Run `task typecheck` to check for type errors
- Run `task lint` and `task format` for TypeScript, `task lint:swift` and `task format:swift` for Swift,
  and `task lint:kotlin` and `task format:kotlin` for Kotlin, which needs Android Studio or a JDK
