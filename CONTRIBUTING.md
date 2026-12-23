# Contributing

## Licensing of Contributions

By submitting a contribution, you agree to license it under `AGPL-3.0-only` ([LICENSE](LICENSE)) with
the [App Store exception](APP-STORE-EXCEPTION.md), and you confirm that you have the right to do so.
You keep the copyright. If you add code or files that someone else made, say where they came from and
what their license is.

## Prerequisites

- **Node.js** 24 or later
- **pnpm** 10+ (installed via Corepack)
- **Xcode** 26.4+ (for iOS development, macOS only)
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

`task release` builds the real app and uploads it to TestFlight. It works from a clean copy of the
last commit on `main`, runs every check first, and stops if anything is wrong. When it is done it
tags the commit, for example `v1.0.0-87`.

```bash
task release
```

To try everything except signing for the App Store and uploading, on any branch:

```bash
task release -- --dry-run
```

**Set up once:**

1. In [App Store Connect](https://appstoreconnect.apple.com), create the app with the bundle ID
   `app.alarming`.
2. Under Users and Access > Integrations, create a team API key with the Admin role, which signing
   needs. Download the key file. Apple only offers it once.
3. Keep the file outside this project, and add these to `.env.local`:

   ```bash
   ASC_KEY_ID="..."
   ASC_ISSUER_ID="..."
   ASC_KEY_PATH="~/.appstoreconnect/AuthKey_....p8"
   ```

The key can publish the app, so treat it like a password.

**Version numbers:** the build number is the number of commits, so it goes up by itself. Once a
version is on the App Store, raise `version` in `app.json` before the next release.

A build only reaches TestFlight. Submitting it for review and releasing it stay manual steps in App
Store Connect.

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
