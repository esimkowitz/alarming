import {
  createdAlarmsSaved,
  getCreatedAlarms,
  getOutsideChanges,
  getSwitches,
  outsideChangesSaved,
  switchesSaved,
} from 'expo-alarm';
import { create } from 'zustand';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { db, schema } from '../db';
import { type Alarm, alarmDefaults, NEW_ALARM, parseAlarm, serializeAlarm } from '../types';
import { applyAlarm, cancelAlarm } from '../scheduling';
import { useSettingsStore } from './settings';

const DAY_MS = 86_400_000;

/** When to erase an alarm that is deleted now from the history. */
export const forgetTime = () => Date.now() + 30 * DAY_MS;

interface AlarmsState {
  alarms: Alarm[];

  loadAlarms: () => void;
  createAlarm: (alarm: Partial<Alarm>) => Alarm;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
  /** Record that one-time alarms are done. The system has already removed them. */
  switchOff: (ids: string[]) => void;
  /** Save the switches made outside the app, such as in Control Center (iOS). */
  importSwitches: () => Promise<void>;
  /** Save the alarms made with Siri or Shortcuts (iOS). The system has them already. */
  importCreated: () => Promise<void>;
  /** Save what Siri changed or deleted (iOS). The system has done it already. */
  importChanges: () => Promise<void>;
}

/** Take a deleted alarm out of the database. Its history stays for a while. */
function erase(id: string): void {
  db.delete(schema.alarms).where(eq(schema.alarms.id, id)).run();
  db.update(schema.wakeLog)
    .set({ forgetAt: forgetTime() })
    .where(eq(schema.wakeLog.alarmId, id))
    .run();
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

  loadAlarms: () => {
    const dbAlarms = db.select().from(schema.alarms).all();
    const alarms = dbAlarms.map(parseAlarm);
    set({ alarms });
  },

  createAlarm: (partial) => {
    const now = new Date().toISOString();
    const alarm: Alarm = {
      enabled: true,
      ...NEW_ALARM,
      ...partial,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    };

    db.insert(schema.alarms).values(serializeAlarm(alarm)).run();

    set((state) => ({ alarms: [...state.alarms, alarm] }));

    void apply(alarm);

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
    cancelAlarm(id).catch(console.error);

    erase(id);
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

  importCreated: async () => {
    const created = await getCreatedAlarms();
    if (created.length === 0) return;

    const now = new Date().toISOString();
    const defaults = alarmDefaults(useSettingsStore.getState().settings);
    for (const { name, ...made } of created) {
      const alarm: Alarm = {
        ...NEW_ALARM,
        ...defaults,
        ...made,
        label: name ?? NEW_ALARM.label,
        createdAt: now,
        updatedAt: now,
      };
      db.insert(schema.alarms).values(serializeAlarm(alarm)).onConflictDoNothing().run();
    }
    get().loadAlarms();
    await createdAlarmsSaved(created.map(({ id }) => id));
  },

  importChanges: async () => {
    const { edited, deleted } = await getOutsideChanges();
    if (edited.length === 0 && deleted.length === 0) return;

    const updatedAt = new Date().toISOString();
    for (const { id, hour, minute, repeatDays, name, maxSnoozes, enabled } of edited) {
      db.update(schema.alarms)
        .set({
          hour,
          minute,
          repeatDays: JSON.stringify(repeatDays),
          label: name ?? NEW_ALARM.label,
          maxSnoozes,
          enabled,
          updatedAt,
        })
        .where(eq(schema.alarms.id, id))
        .run();
    }
    deleted.forEach(erase);
    get().loadAlarms();
    await outsideChangesSaved(
      Object.fromEntries(edited.map(({ id, revision }) => [id, revision])),
      deleted
    );
  },

  importSwitches: async () => {
    const switches = await getSwitches();
    const changes = Object.entries(switches);
    if (changes.length === 0) return;

    for (const [id, enabled] of changes) {
      db.update(schema.alarms).set({ enabled }).where(eq(schema.alarms.id, id)).run();
    }
    set((state) => ({
      alarms: state.alarms.map((a) => (a.id in switches ? { ...a, enabled: switches[a.id] } : a)),
    }));
    await switchesSaved(switches);
  },
}));
