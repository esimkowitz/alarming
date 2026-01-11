# Alarming

Alarm clock app built with Expo/React Native that plays through silent mode and DND, featuring wake-up challenges (QR, NFC, math, memory).

## Quick Reference

- **Run iOS**: `pnpm ios`
- **Run Android**: `pnpm android`
- **Type check**: `npx tsc`
- **Package manager**: pnpm (via Corepack)

> **Note**: This app requires native development builds (not Expo Go). Features like `@expo/ui` native components and alarm scheduling APIs aren't available in Expo Go. Use `pnpm ios` or `pnpm android` to build and run.

## Tech Stack

- **Expo 54** with Expo Router (file-based routing)
- **React Native 0.81** / React 19
- **TypeScript** (strict mode)
- **Zustand** for state management
- **Drizzle ORM** + expo-sqlite for persistence
- **React Native Paper** (Material Design 3)
- **@expo/ui** for native pickers (SwiftUI/Jetpack Compose)

## Project Structure

```
app/                    # Expo Router screens (file path = route)
├── (tabs)/             # Tab navigation (alarms, targets, settings)
├── alarm/              # /alarm/new and /alarm/[id]
├── challenge/          # Wake-up challenge screens
└── ringing/            # Active alarm UI

components/             # Reusable components
├── ui/                 # Platform-adaptive components (TimePicker, DatePicker, Slider)
└── *.tsx               # Shared components (AlarmEditor, AlarmListItem, etc.)

lib/
├── db/                 # Drizzle schema and DB init
├── stores/             # Zustand stores (alarms, targets, settings, activeAlarm)
├── types.ts            # TypeScript types and helpers
└── utils/              # Utilities (time formatting)
```

## Key Patterns

### Imports
Use `@/` path alias for project root imports:
```typescript
import { useAlarmsStore } from '@/lib/stores';
import { Alarm } from '@/lib/types';
```

### Platform-Specific Components
Metro resolves `.ios.tsx` and `.android.tsx` automatically:
```
components/ui/
├── TimePicker.tsx          # Type definitions (shared)
├── TimePicker.ios.tsx      # SwiftUI implementation
└── TimePicker.android.tsx  # Jetpack Compose implementation
```
Import from the base file; Metro picks the right implementation at build time.

### State Management
Zustand stores in `lib/stores/` sync with SQLite. Always use store actions for data mutations:
```typescript
const { alarms, createAlarm, updateAlarm } = useAlarmsStore();
```

### Database Types
Alarm has JSON fields that need parsing. Use helpers in `lib/types.ts`:
```typescript
parseAlarm(dbAlarm)    // DB row → runtime Alarm
serializeAlarm(alarm)  // runtime Alarm → DB row
```

### Component Styling
- Use `StyleSheet.create()` at bottom of file
- Apply theme colors dynamically via `useColorScheme()`:
```typescript
const colorScheme = useColorScheme() ?? 'light';
const colors = Colors[colorScheme];
```

## Adding New Features

### New Screen
1. Create file in `app/` (path = route)
2. Configure header in parent `_layout.tsx` if needed

### New Challenge Type
1. Add to `ChallengeType` union in `lib/types.ts`
2. Create screen in `app/challenge/`
3. Update `AlarmEditor` to configure it
4. Update ringing screen to route to it

### New Alarm Field
1. Add column in `lib/db/schema.ts`
2. Add to `Alarm` interface in `lib/types.ts`
3. Update store actions in `lib/stores/alarms.ts`
4. Add UI in `components/AlarmEditor.tsx`

## Claude Code

Plan files should be stored in `.claude/plans/` within the repo.
