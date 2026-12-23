import { create } from 'zustand';
import { db, schema } from '../db';
import { AppSettings, DEFAULT_SETTINGS } from '../types';

interface SettingsState {
  settings: AppSettings;

  loadSettings: () => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,

  loadSettings: () => {
    const rows = db.select().from(schema.settings).all();

    const loaded: Partial<AppSettings> = {};
    for (const row of rows) {
      try {
        (loaded as Record<string, unknown>)[row.key] = JSON.parse(row.value);
      } catch {
        // Not JSON, so the default stays
      }
    }

    set({ settings: { ...DEFAULT_SETTINGS, ...loaded } });
  },

  updateSettings: (updates) => {
    for (const [key, json] of Object.entries(updates)) {
      const value = JSON.stringify(json);
      db.insert(schema.settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
        .run();
    }
    set({ settings: { ...get().settings, ...updates } });
  },
}));
