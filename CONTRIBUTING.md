# Contributing

## Prerequisites

- **Node.js** 22.13 or later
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

## Project Structure

```
app/                    # Expo Router screens
├── (tabs)/             # Tab navigation (alarms, targets, settings)
├── alarm/              # Alarm creation and editing
├── challenge/          # Wake-up challenge screens
└── ringing/            # Active alarm UI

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

- **useAlarmStore** — load, create, update, delete alarms
- **useTargetStore** — manage scan targets
- **useSettingsStore** — app-wide defaults
- **useActiveAlarmStore** — tracks the currently ringing alarm

## Adding a New Screen

1. Create a new file in `app/` following Expo Router conventions
2. The file path becomes the route (e.g., `app/foo/bar.tsx` → `/foo/bar`)
3. Use `Stack.Screen` options in `_layout.tsx` files to configure headers

## Adding a New Challenge Type

1. Create a new screen in `app/(session)/challenge/`
2. Implement the challenge UI with a 30-second timeout
3. Add the new type to `ChallengeType` in `lib/types.ts`
4. Update the ringing screen to route to your challenge
5. Add configuration options to the alarm editor

## Code Style

- TypeScript strict mode is enabled
- Use the `@/` path alias for imports from the project root
- Follow existing patterns in the codebase
- Run `npx tsc` to check for type errors
