import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db';
import { Alarm, parseAlarm, DEFAULT_SETTINGS } from '../types';
import { scheduleAlarmNotification, cancelAlarmNotification } from '../scheduling';

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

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
    const id = generateId();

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

    // Schedule notification if enabled
    if (alarm.enabled) {
      scheduleAlarmNotification(alarm).catch(console.error);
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

    // Reschedule notification
    cancelAlarmNotification(id)
      .then(() => {
        if (updatedAlarm.enabled) {
          return scheduleAlarmNotification(updatedAlarm);
        }
      })
      .catch(console.error);
  },

  deleteAlarm: (id) => {
    // Cancel notification first
    cancelAlarmNotification(id).catch(console.error);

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
