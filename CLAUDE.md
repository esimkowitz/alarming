# Alarming

Alarm clock app built with Expo/React Native that plays through silent mode and DND, featuring wake-up challenges (codes, tags, math, memory, typing and a maze).

## Quick Reference

Use [Task](https://taskfile.dev) to run project commands. Available tasks are automatically discovered at session start.

> **Note**: This app requires native development builds (not Expo Go). Features like `@expo/ui` native components and alarm scheduling APIs aren't available in Expo Go. Use `task ios` or `task android` to build and run.

## Tech Stack

- **Expo 58** with Expo Router (file-based routing)
- **React Native 0.88** / React 19.3
- **TypeScript** (strict mode)
- **Zustand** for state management
- **Drizzle ORM** + expo-sqlite for persistence
- **@expo/ui** for native controls (SwiftUI/Jetpack Compose)

## Project Structure

What the names don't say:

```
app/(session)/          # Shown because of an alarm: ringing, the challenge and the wake-up check
app/(tabs)/settings/    # Also the codes and tags
app/alarm/              # The editor, and choosing its sound and challenges
app/code/               # Adding a code: scan or make one, name it, print it
app/welcome/            # What a new user sees first, up to the editor for the first alarm
components/ui/          # Native controls, one file per platform
lib/challenges/         # Rules of the challenges, and of choosing them, which the website uses too
lib/clock/              # The clock's drawing, faces and antics, which the website uses too
lib/codes/              # Rules of the codes to scan, and the ones to print
lib/mornings/           # Streaks and stats, worked out from the wake log
lib/onboarding/         # Who sees the welcome, which page is next, and the tips in the editor
packages/expo-alarm/    # Native module that schedules and rings the alarms, in Swift and Kotlin
plugins/                # Expo config plugins, which change the native projects at build time
targets/widgets/        # Widget extension: countdown, widgets and the Control Center switch
site/                   # The alarming.app website
```

## Key Patterns

### Imports

Use `@/` path alias for project root imports:

```typescript
import { useAlarmsStore } from '@/lib/stores';
import { Alarm } from '@/lib/types';
```

Import React Navigation hooks and themes from `expo-router`, or from `expo-router/react-navigation` if
only that has them. Never from `@react-navigation/*`.

### Platform-Specific Components

Metro resolves `.ios.tsx` and `.android.tsx` automatically:

```
components/ui/
├── Switch.tsx              # Type definitions (shared)
├── Switch.ios.tsx          # iOS implementation
└── Switch.android.tsx      # Jetpack Compose implementation
```

Import from the base file; Metro picks the right implementation at build time.

### State Management

Zustand stores in `lib/stores/` sync with SQLite. Always use store actions for data mutations:

```typescript
const alarms = useAlarmsStore((state) => state.alarms);
useAlarmsStore.getState().updateAlarm(id, { enabled: false });
```

### iOS Alarm Engine

On iOS (26.1 or later), Swift decides what every alarm does and JavaScript only follows, because
Lock Screen buttons must work while the app is closed. In `packages/expo-alarm/ios/`:

- `Core/` holds the rules (snooze, challenge, re-ring, wake-up check) in plain Swift, with no AlarmKit. Change
  behavior here, and test it with `task test:swift`.
- `AlarmEngine.swift` carries out what the rules decide, using AlarmKit.
- `AlarmIntents.swift` holds the Lock Screen buttons.
- `ChallengeSound.swift` plays the sound while a challenge is open, since AlarmKit stops at Stop, and on the ringing
  screen, for an alarm that iOS keeps silent. If the alarm does sound, iOS keeps the app from playing too.
- `MediaVolume.swift` turns the media volume up while the app plays an alarm, by moving Apple's own slider out of sight, as
  iOS has no API for it. It must never stay up: it goes back as soon as the app is being left. Never with headphones.

An alarm without a challenge asks for easy math once its snoozes are used up. The engine decides that
(`AlarmRecord.challengeCount`), and `challengesFor` says what to show.

The speaker switch on the challenge page turns the challenge's sound on or off until the alarm rings again
(`soundChoice` in the record). It doesn't count as progress, so it can't hold off the next ring. Android does the same.

AlarmKit has no volume or fade-in, so `Core/SoundLibrary.swift` writes a changed copy of the sound to
`Library/Sounds` when an alarm is saved. A new field in `AlarmPlan` or `AlarmRecord` needs a default in
its `init(from:)`, or an app update forgets every alarm that is already set.

Snoozes, re-rings and the wake-up check are AlarmKit timers, so iOS counts down to them on the Lock
Screen and Dynamic Island. The extension in `targets/widgets/` draws that, and must ship with any
countdown, or iOS may drop alarms. AlarmKit's own snooze button would skip our rules, so never use it.

The extension cannot link the `ExpoAlarm` pod. A file that both need is linked into `targets/widgets/`
with a symlink, never copied. Widgets only draw the `WidgetSnapshot` that the engine writes to the App
Group. `AlarmBook` keeps every alarm, off too, so that Control Center can switch one while the app is
closed. What Siri, Shortcuts and Control Center do waits in its `outbox`, and the app saves that to SQLite
(`importOutside`) before it syncs. Each change there has a revision, which the app confirms, so that one that comes in
while the app is saving is never lost. A switch must never be a way out of a morning (`switchOffRefusal`).
Widgets use the app's fonts, as symlinks listed in the extension's `Info.plist`. Those on the Home Screen have `Clock`,
small pictures of the icon's clock that `task generate:icons` draws. Control Center and the Lock Screen widgets have the
bell of `BellSwitch`, as custom symbols from `scripts/bell-symbol.ts`, which repeats its shapes: change both.

An app can neither read the alarm volume nor play at it, so previews of sounds use the media volume. "Test
alarm" rings a real alarm for that reason. The engine keeps it out of `records`, so it opens no screen and is
not in the wake log.

When a ringing alarm ends, iOS can leave an empty Live Activity in the Dynamic Island, which the app cannot see or
end. `StuckActivity` clears it the next time the app is on screen, also during a challenge or a snooze: it starts a Live
Activity with the highest score, then rings a silent alarm and stops it at once. Only the start needs the app on screen.
That works only if the empty one is alone there, so the next ring is set for a time meanwhile, not as a countdown
(`isClearing`). Ours shows the countdown until the real one is back.

Always schedule the next ring before silencing the current one, so a failure never leaves an alarm
silent. `lib/scheduling/useAlarmRouting.ts` opens the screen for the state the engine reports.

A ring can be silent without the app knowing, as AlarmKit says `alerting` all the same. Locking an unlocked phone cuts
its sound. On an unlocked phone where two other apps have a Live Activity, it only buzzes once, as iOS keeps ours
waiting for a place in the Dynamic Island. So every ring has two things that an answer takes away:

- Backups after 1, 3, 6 and 10 minutes (`setBackups`), since the phone locks itself meanwhile and a locked one rings.
- A time-sensitive notification after 5 seconds (`Core/RingNotice.swift` decides, `RingNotices.swift` sets it). iOS wakes
  the app when an alarm goes off, so that of a ring under way must stay until it has come. With the app open there is none.

### Android Alarm Engine

Android (9 or later) works the same way, in `packages/expo-alarm/android/src/main/java/expo/modules/alarm/`:

- `core/` holds the same rules in plain Kotlin, without Android imports. Change both, and test with `task test:kotlin`.
- `AlarmEngine.kt` carries out what they decide, one thing at a time. Nothing else changes an alarm.
- `AlarmService.kt` is told what should be heard now, and works out what to start or stop.

The rules differ from iOS in a few places. Android says when an alarm rings (`due`), so nothing has to find missed
rings later. A ring that nobody answers ends after 15 minutes, and its backup checks every minute that it still
sounds. Leaving the app while it rings changes nothing, since the sound goes on. `restore` sets everything again
after a restart, an app update, and a change of the clock or time zone.

After a restart, alarms ring before the phone is unlocked for the first time, but the app and its database cannot be
opened yet. So the receiver, the service and `AlarmActivity` are `directBootAware`, and may only use `AlarmStore`.
They and the permissions are in the module's own `AndroidManifest.xml`. The config plugin only changes the app's activity.
The app shows over the lock screen while an alarm needs the user, and never otherwise (`LockScreen`).

Android shows a ringing alarm through its notification, so that needs a permission of its own (`ScreenAccess`). It is
asked for when an alarm is set. The notification stays silent while the app is visible.

A new field in `AlarmPlan` or `AlarmRecord` needs a default in `AlarmJson.kt`, for alarms that are already saved.

An alarm rings at a share of the phone's alarm volume. If that is very low, the app warns when an alarm is set, and
the ring raises it for a while (`PhoneVolume`).

### Time Zones

`Date` keeps to the time zone the app was started in, because Hermes caches it. `followTimeZone` starts the app again
when it is opened in another zone, but not on a page with something unsaved. Add such a page to its list.

### Wake Log

`wake_log` holds one row for each thing an alarm did (rang, snoozed, solved, up, missed and so on), and
`lib/mornings/stats.ts` works out everything from it. Add a stat there, not a column, so that it also covers
past mornings. `details.ts` beside it has the stats per alarm and challenge, and compares nothing until each side has
10 mornings. What was solved in place of a challenge never counts in that challenge's time or mistakes.

On iOS the rules in `Core/` write it, as `.log` effects, because an alarm can ring and be stopped while the app
is closed. `importLog` copies it into the database. iOS never says that nobody answered, so the rules find those
rings later, from `loggedUntil`. Android knows, and logs `missed` when a ring ends unanswered.

`morning_motion` holds what the phone's motion said about a morning, if the user allowed it (iOS). `MotionReader` reads it,
`Core/MotionRules.swift` decides what it means, and only the result is saved. No steps is **unknown**, never
"stayed in bed". iOS keeps motion for seven days, and `importMotion` looks at each morning once, 20 minutes after it.
The simulator has no motion.

Only the app knows how a challenge was solved. It gives that to `finishChallenge` as a `ChallengeResult`, and
Swift passes it on without reading it. In the table, `challenge` is what the alarm asked for, `fallback` is what
was solved in its place and why, and `mistakes` are those in what was solved.

### Database Types

Alarm has JSON fields that need parsing. Use helpers in `lib/types.ts`:

```typescript
parseAlarm(dbAlarm); // DB row → runtime Alarm
serializeAlarm(alarm); // runtime Alarm → DB row
```

An alarm's `challenges` is an ordered list; an empty list means no challenge. An empty `label` means that nobody named
it: show `nameOf(alarm)`, never the label.

A challenge must never be a dead end. One that needs a thing or a permission calls `onFallback` with
the reason when that is missing, and five sums take its place (`useChallengeRun`). `Detour` is the page that offers them. The engine
does not notice: it only counts challenges.

### Database Changes

Never edit the tables by hand or change a migration that has shipped. Change `lib/db/schema.ts`,
run `task db:migration -- --name <name>`, and commit the SQL and generated files. If the change
needs existing data converted, add the SQL to the new migration and cover it in
`lib/db/migrate.test.ts`.

### Tests

Unit tests sit next to the code as `*.test.ts`. Tests that touch the database run against real
SQLite through `__mocks__/expo-sqlite.ts`. Don't put tests in `app/`: Expo Router treats every file
there as a route. The website's tests in `site/` use Vitest, so import from `vitest` there.

### Look

The design comes from the app icon: `constants/Colors.ts` holds the palette (dark mode is its own
design, not an inverted copy) and `constants/Fonts.ts` the bundled fonts. `Colors.test.ts` checks that
every text and background pair is readable, so add new pairs there.

- `ClockFace` is the clock from the icon, with its moods. Decoration only: say the same in text.
- `DoubleVision` is text seen double, and gets sharper as a challenge is solved. Its copies are see-through, as
  the clock's are (`GHOST_OPACITY`). The website's `.double` and the app icon repeat that, and `clock.test.ts` compares them.
- `CollapsingHeader` stays over a page and gets smaller as it scrolls: the clock sinks behind it. It
  comes before the page, so that VoiceOver reads it first, and the page only makes its room.
  `useCollapsingHeader` gives a page everything for both. `NextAlarmHeader` is the one over the alarms. Alarms, Mornings, Settings, Codes and
  tags, Sound and Licenses have one, each with something the clock wears (`ClockGear`).
- `useClockAntics` lets the clock look around, wink and answer a tap. While no alarm is set he is upset, with faces of
  his own. Still decoration only.
- The clock is plain data in `lib/clock/`, which the website uses too, so nothing there may import React or `@/`.
  `drawing.ts` and `faces.ts` are what he looks like, and `antics.ts` decides what he does and how each movement goes.
  The app and the website only carry that out, each as a `ClockBody`. The app icon is artwork of its own.
- `TextButton` is the less important way on, below a `BigButton`.
- `BellSwitch` turns an alarm on and off, and is a switch for VoiceOver. It swings only in front of the user: what
  changed while the app was away is just so when it opens (`lib/scheduling/watching.ts`).
- `WakeLayout` places the text, clock and buttons of a screen that wakes someone up.
- `useFrameColors` gives a challenge its own dark background, and `ScanCamera` is the round camera.
- `ChoiceList` is a headline with colored rows that each open a screen.
- `SettingRow` is one line of the editor or Settings. What comes and goes with another setting goes last, so that
  nothing moves under a finger.
- `SoundShape` draws a sound. `task generate:sounds` measures the shapes from the files.

- `HeaderButton` is a button at the top of a screen: an X, a check or a plus on iPhone, so that it also
  fits in the side column of an iPhone Duo. Save and Done are dark red. Bright red is for adding. Android
  has the word Save, and an X for Done, as Material asks. A stack with such screens takes its options from
  `useHeaderOptions`, and the screens take their width and top padding from `usePageLayout`.

A page that covers the others uses `transparentModal` on iOS, or the page below does not notice that an
iPhone Duo is turned. Wrap its stack in `PageLayer`, which hides covered pages from VoiceOver, and put
`LightStatusBar` on a page that is always dark.

What is on or off, or chosen or not, is the same drawing in other colors, so that it never moves.

Use native controls for entering or choosing a value, and our own look for seeing alarms and waking up.

An iPhone Duo has its status and tab bars in a column on the right, so keep content clear of
`insets.right` as well as the top and bottom. Its status icons are dark or light like the page, so a
colored row may only run under that column from `belowSideStatus()` down. Start text at
`belowTopEdge()`, or it sits in the curve of the corner. Where a screen is side by side, its buttons go
on the right.

`isWideWindow()` decides whether a screen goes side by side: an open iPhone Duo, an unfolded Android
phone, or a tablet on its side. Android has no side column (`insets.right` is 0), and its tab bar is the
native one at the bottom. Its colors are `androidTabs`, or Android takes them from the wallpaper.

### Onboarding

The welcome (`app/welcome/`) ends in the real editor, where five tips point at its parts. `lib/onboarding/` decides who
sees what. Someone with an alarm is never new, so an update or a restored phone shows neither. "Show the welcome again"
in Settings starts it over, and `ready.tsx` brings back the tips. Nothing rings during it.

- Ask for permission only in the welcome or when an alarm needs it, never at the start of the app. The page before the
  system's question has one button, "Continue", as Apple may reject an app that offers its own choice.
- On Android, `authorized` means that an alarm can ring. Notifications only decide whether it shows itself
  (`ScreenAccess`), so someone who refuses those still goes on to the editor.
- On iPhone, notifications are a second question, after the one for alarms. Someone who refuses them still has working
  alarms, so nothing warns about it. Settings has a row for them.
- Tips dim nothing and move nothing, so that every control under them works. A new part of the editor that gets a tip
  needs a place in `TIPS`, words in `tipWords` and `onLayout={tips.measure(…)}`.
- The system's Save button cannot be measured. On an iPhone Duo its place is `sideSaveButton` in `constants/Layout.ts`:
  measure it again when the header changes.
- The clock says "I" only in the welcome and the wake-up check. No text promises that an alarm always rings.

### Links

`constants/Links.ts` holds every address the app opens. Each needs a page in `site` or a line in
`site/public/_redirects`, and a page must lose its line, as a redirect hides it. Never link from the screens
that wake someone up, and put nothing about the user or the version in an address.

### Website

`site/` is alarming.app: plain HTML pages, built by Vite and deployed when `main` changes. Each HTML file in it
is a page, so `support.html` is `/support`. `<!-- part: footer -->` puts in `src/parts/footer.html`. `<!-- clock: startled 620 lively -->`
draws the app's clock (`src/drawing.ts`), and `clocks.ts` has him show the time, and answer taps if he is `lively`.
Math, memory, typing and the maze can be played on the first screen of the home page. `src/challenges/` only draws them: the
rules are the app's own, so what it takes from `lib/challenges/` may not import React or `@/`. `<!-- calendar -->` draws a
month of Mornings with the app's small clocks (`lib/clock/day.ts`), and a test keeps the streak beside it right. No cookies,
and nothing from other servers but the Cloudflare Web Analytics script, which Cloudflare adds to the live pages
(it isn't in our code) and `privacy.html` describes. Once an address has shipped, redirect it but never remove it, as
installed apps keep their links. The donation link may only be on the home page. What a page says must be true
for the released app, and a change to what the app stores or asks for also changes `privacy.html`.

### Licenses

`task generate:licenses` lists every sound, font, package and native library in the app, for the Licenses
page. It fails on a license it does not know. Native libraries that no npm package covers are in
`assets/licenses/native.yaml`, by hand: read its first lines when adding a package with native code.

### Component Styling

- Use `StyleSheet.create()` at bottom of file
- Apply theme colors dynamically via `useColorScheme()`:

```typescript
const colors = Colors[useColorScheme()];
```

### NFC Tags

A tag is known by its factory number (`lib/codes/tags.ts`), so nothing is written to it. `readTag()` in
`lib/codes/readTag.ts` opens Apple's sheet, for adding a tag and for the challenge. The sheet only makes the app
inactive, not a background app, so the engine does not count it as leaving. iOS closes it after a minute, so a
page below it always needs a way to open it again. `canReadTags` hides tags on iPad, and on Android phones without NFC.
The simulator cannot read tags and shows the way out instead.

Android has no such sheet, so there a page of ours reads for as long as it is open (`useTagReader`): `Tapping.android.tsx`
for the challenge and `app/code/tag.tsx` for a new tag. NFC can be off, and does not work while the phone is locked, so
both offer a way out of that. `startTrip` gives 30 seconds, once per morning, to switch it on in the system's settings.
Emulators cannot read tags.

## Adding New Features

### New Screen

1. Create file in `app/` (path = route)
2. Configure header in parent `_layout.tsx` if needed

### New Challenge Type

1. Add to `ChallengeType` union in `lib/types.ts`
2. Write a component in `components/challenges/` that takes `ChallengeProps` and calls `onStep` each time
   something is right, and `onMistake` when it is wrong. The frame around it counts, gives more time and moves on.
3. Register it in `components/challenges/index.ts` with its number of steps
4. Offer it in `app/alarm/challenges.tsx`, describe it and its levels in `lib/challenges/info.ts`, name it
   in `ChallengeTile`, and give it a `ChallengeIcon` and its colors in `Colors.challenges`
5. Keep its rules in `lib/challenges/`, without React, and test them there

### New Alarm Field

1. Add column in `lib/db/schema.ts` and create a migration (see Database Changes)
2. Add to `Alarm` interface in `lib/types.ts`
3. Give it a value in `NEW_ALARM`, also in `lib/types.ts`
4. Add UI in `components/AlarmEditor.tsx`, or in `components/AlarmRows.tsx` if Settings should offer it for new
   alarms too. Then it also needs a default in `AppSettings` and a place in `alarmDefaults`

## Claude Code

### Task Runner (IMPORTANT)

**Always use Taskfile for running commands.** Never add scripts to `package.json` - all new commands should be added to `Taskfile.yaml` instead.

**Never use `npm` to run scripts.** Always use `task` if the script exists in Taskfile.yaml (add it if it's a reusable script), otherwise use `pnpm`.

Available tasks from `Taskfile.yaml` are automatically indexed on session start and after context compaction. Common tasks:

- `task ios` / `task android` - Build and run the dev app
- `task release -- --dry-run` - Check that a release would work
- `task clean:derived` - Remove Xcode build folders left by deleted worktrees (`task ios` also does it)
- `task clean:stale` - List finished worktrees and merged branches; `/clean-stale` removes them
- `task typecheck` - Run TypeScript type checking
- `task test` - Run unit tests
- `task test:swift` - Test the iOS alarm rules (no simulator needed)
- `task test:kotlin` - Test the Android alarm rules (no emulator needed)
- `task site:dev` - Run the website on this computer
- `task site:typecheck` / `task site:test` - Check the website's types, and run its tests with Vitest
- `task db:migration -- --name <name>` - Create a migration after changing the schema
- `task lint` / `task lint:fix` - Run Oxlint, with the Expo rules from `eslint-plugin-expo`
- `task format` / `task format:check` - Run Oxfmt
- `task lint:swift` / `task format:swift` - Check or format the Swift code with swift-format
- `task lint:kotlin` / `task format:kotlin` - Check or format the Kotlin code with ktlint

`task ios` and `task android` build **Alarming Dev** (`app.alarming.dev`), so they never replace the
real app. Only `task release` builds the real one. Never run `task release` without being asked:
it uploads to TestFlight. `task release -- --dry-run` is safe.

Delete any simulator you create (`xcrun simctl delete <udid>`) once you have finished with it: each one takes
several GB and outlives the worktree.

Run `pnpm expo prebuild --platform ios` after adding a file to `targets/widgets/` or changing its
`expo-target.config.js`.

Run only the checks for what changed, as CI does: `lint:swift` and `test:swift` for Swift, `lint:kotlin` and
`test:kotlin` for Kotlin, and `site:typecheck` and `site:test` for `site/`. The other checks always run.

### MCP Servers (IMPORTANT)

Available MCP tools:

- `mcp__apple-docs__*` - Search Apple developer documentation (choose_technology, search_symbols, get_documentation)
- `mcp__expo-mcp__*` - Query Expo documentation and APIs
