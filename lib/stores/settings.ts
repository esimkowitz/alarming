import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db';
import { AppSettings, DEFAULT_SETTINGS } from '../types';

interface SettingsState {
  settings: AppSettings;
  isLoading: boolean;

  // Actions
  loadSettings: () => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoading: true,

  loadSettings: () => {
    const rows = db.select().from(schema.settings).all();

    const loaded: Partial<AppSettings> = {};
    for (const row of rows) {
      try {
        (loaded as Record<string, unknown>)[row.key] = JSON.parse(row.value);
      } catch {
        // Skip invalid JSON
      }
    }

    set({
      settings: { ...DEFAULT_SETTINGS, ...loaded },
      isLoading: false,
    });
  },

  updateSettings: (updates) => {
    const currentSettings = get().settings;
    const newSettings = { ...currentSettings, ...updates };

    // Save each updated key to the database
    for (const [key, value] of Object.entries(updates)) {
      const jsonValue = JSON.stringify(value);

      // Upsert: try insert, on conflict update
      const existing = db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.key, key))
        .get();

      if (existing) {
        db.update(schema.settings)
          .set({ value: jsonValue })
          .where(eq(schema.settings.key, key))
          .run();
      } else {
        db.insert(schema.settings)
          .values({ key, value: jsonValue })
          .run();
      }
    }

    set({ settings: newSettings });
  },
}));
