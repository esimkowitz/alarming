import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { db, schema } from '../db';
import { Alarm, parseAlarm, DEFAULT_SETTINGS } from '../types';
import { scheduleAlarm, cancelAlarm, rescheduleAlarm } from '../scheduling';

interface AlarmsState {
  alarms: Alarm[];
  isLoading: boolean;

  // Actions
  loadAlarms: () => void;
  createAlarm: (alarm: Partial<Alarm>) => Alarm;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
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
      snoozeDurationMinutes:
        partial.snoozeDurationMinutes ?? DEFAULT_SETTINGS.defaultSnoozeDurationMinutes,
      maxSnoozes: partial.maxSnoozes ?? DEFAULT_SETTINGS.defaultMaxSnoozes,
      challengeType: partial.challengeType ?? DEFAULT_SETTINGS.defaultChallengeType,
      challengeConfig: partial.challengeConfig ?? {},
      muteWhileSolving: partial.muteWhileSolving ?? DEFAULT_SETTINGS.defaultMuteWhileSolving,
      createdAt: now,
      updatedAt: now,
    };

    // Insert into database
    db.insert(schema.alarms)
      .values({
        ...alarm,
        repeatDays: JSON.stringify(alarm.repeatDays),
        challengeConfig: JSON.stringify(alarm.challengeConfig),
      })
      .run();

    set((state) => ({ alarms: [...state.alarms, alarm] }));

    // Schedule alarm if enabled
    if (alarm.enabled) {
      console.log('[createAlarm] Scheduling new alarm:', alarm.id);
      scheduleAlarm(alarm)
        .then(() => console.log('[createAlarm] Alarm scheduled successfully:', alarm.id))
        .catch((error) => console.error('[createAlarm] Failed to schedule alarm:', error));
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
      .set({
        ...updatedAlarm,
        repeatDays: JSON.stringify(updatedAlarm.repeatDays),
        challengeConfig: JSON.stringify(updatedAlarm.challengeConfig),
      })
      .where(eq(schema.alarms.id, id))
      .run();

    set((state) => ({
      alarms: state.alarms.map((a) => (a.id === id ? updatedAlarm : a)),
    }));

    // Reschedule alarm (with delay to avoid AlarmKit race condition)
    rescheduleAlarm(updatedAlarm).catch(console.error);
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
}));
