import { create } from 'zustand';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { db, schema } from '../db';
import { Alarm, parseAlarm, serializeAlarm, DEFAULT_SETTINGS } from '../types';
import { applyAlarm, cancelAlarm } from '../scheduling';

interface AlarmsState {
  alarms: Alarm[];
  isLoading: boolean;

  // Actions
  loadAlarms: () => void;
  createAlarm: (alarm: Partial<Alarm>) => Alarm;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
  /** Record that one-time alarms are done. The system has already removed them. */
  switchOff: (ids: string[]) => void;
}

/** Pass an alarm on to the system. If that fails, show it as off, because it is. */
async function apply(alarm: Alarm): Promise<void> {
  const worked = await applyAlarm(alarm);
  if (!worked && alarm.enabled) {
    useAlarmsStore.getState().switchOff([alarm.id]);
  }
}

export const useAlarmsStore = create<AlarmsState>((set, get) => ({
  alarms: [],
  isLoading: true,

  loadAlarms: () => {
    const dbAlarms = db.select().from(schema.alarms).all();
    const alarms = dbAlarms.map(parseAlarm);
    set({ alarms, isLoading: false });
  },

  createAlarm: (partial) => {
    const now = new Date().toISOString();
    const id = randomUUID();

    const alarm: Alarm = {
      id,
      label: partial.label ?? 'Alarm',
      hour: partial.hour ?? 7,
      minute: partial.minute ?? 0,
      enabled: partial.enabled ?? true,
      repeatDays: partial.repeatDays ?? [],
      soundId: partial.soundId ?? DEFAULT_SETTINGS.defaultSoundId,
      volume: partial.volume ?? DEFAULT_SETTINGS.defaultVolume,
      fadeInSeconds: partial.fadeInSeconds ?? DEFAULT_SETTINGS.defaultFadeInSeconds,
      snoozeDurationMinutes:
        partial.snoozeDurationMinutes ?? DEFAULT_SETTINGS.defaultSnoozeDurationMinutes,
      maxSnoozes: partial.maxSnoozes ?? DEFAULT_SETTINGS.defaultMaxSnoozes,
      challenges: partial.challenges ?? DEFAULT_SETTINGS.defaultChallenges,
      wakeCheckMinutes: partial.wakeCheckMinutes ?? DEFAULT_SETTINGS.defaultWakeCheckMinutes,
      muteWhileSolving: partial.muteWhileSolving ?? DEFAULT_SETTINGS.defaultMuteWhileSolving,
      createdAt: now,
      updatedAt: now,
    };

    // Insert into database
    db.insert(schema.alarms).values(serializeAlarm(alarm)).run();

    set((state) => ({ alarms: [...state.alarms, alarm] }));

    if (alarm.enabled) {
      void apply(alarm);
    }

    return alarm;
  },

  updateAlarm: (id, updates) => {
    const now = new Date().toISOString();
    const currentAlarm = get().alarms.find((a) => a.id === id);
    if (!currentAlarm) return;

    const updatedAlarm: Alarm = {
      ...currentAlarm,
      ...updates,
      updatedAt: now,
    };

    // Update in database
    db.update(schema.alarms)
      .set(serializeAlarm(updatedAlarm))
      .where(eq(schema.alarms.id, id))
      .run();

    set((state) => ({
      alarms: state.alarms.map((a) => (a.id === id ? updatedAlarm : a)),
    }));

    void apply(updatedAlarm);
  },

  deleteAlarm: (id) => {
    // Cancel alarm first
    cancelAlarm(id).catch(console.error);

    db.delete(schema.alarms).where(eq(schema.alarms.id, id)).run();
    set((state) => ({
      alarms: state.alarms.filter((a) => a.id !== id),
    }));
  },

  toggleAlarm: (id) => {
    const alarm = get().alarms.find((a) => a.id === id);
    if (alarm) {
      get().updateAlarm(id, { enabled: !alarm.enabled });
    }
  },

  switchOff: (ids) => {
    if (ids.length === 0) return;
    db.update(schema.alarms).set({ enabled: false }).where(inArray(schema.alarms.id, ids)).run();
    set((state) => ({
      alarms: state.alarms.map((a) => (ids.includes(a.id) ? { ...a, enabled: false } : a)),
    }));
  },
}));
