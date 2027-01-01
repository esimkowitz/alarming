import {
  cancelAlarm,
  getOutsideChanges,
  type OutsideChange,
  outsideChangesSaved,
} from 'expo-alarm';
import { create } from 'zustand';
import { eq, inArray } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { syncsDone } from '../scheduling/alarms';
import { db, schema } from '../db';
import { type Alarm, nameOf, NEW_ALARM, newAlarm, parseAlarm, serializeAlarm } from '../types';
import { applyAlarm, syncAlarms } from '../scheduling';
import { DAY_MS } from '../utils/time';
import { useSettingsStore } from './settings';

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
  /** Bring the system in line with the alarms, and switch off those that are done. */
  syncWithSystem: () => Promise<void>;
  /** Save what Siri, Shortcuts or Control Center did (iOS). The system has done it already. */
  importOutside: () => Promise<void>;
}

/** Take a deleted alarm out of the database. Its history stays for a while. */
function erase(id: string): void {
  db.delete(schema.alarms).where(eq(schema.alarms.id, id)).run();
  db.update(schema.wakeLog)
    .set({ forgetAt: forgetTime() })
    .where(eq(schema.wakeLog.alarmId, id))
    .run();
}

/** Put what happened to an alarm outside the app in the database. */
function saveOutside(change: OutsideChange): void {
  if (change.kind === 'deleted') return erase(change.id);

  const { id, kind, name, enabled, hour, minute, repeatDays, maxSnoozes } = change;
  const { alarms } = schema;
  const row = db.select().from(alarms).where(eq(alarms.id, id)).get();
  // A new one may be here already, if it changed again since
  if (!row && kind !== 'created') return;

  const now = new Date().toISOString();
  const alarm: Alarm = row
    ? parseAlarm(row)
    : {
        ...newAlarm(useSettingsStore.getState().settings),
        id,
        enabled,
        createdAt: now,
        updatedAt: now,
      };
  // The system calls one without a name Alarm too
  const label = nameOf(alarm) === name ? alarm.label : name;
  const news = kind === 'switched' ? {} : { label, hour, minute, repeatDays, maxSnoozes };
  const values = serializeAlarm({ ...alarm, ...news, enabled, updatedAt: now });

  if (row) db.update(alarms).set(values).where(eq(alarms.id, id)).run();
  else db.insert(alarms).values(values).run();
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

  syncWithSystem: async () => {
    const done = await syncAlarms(get().alarms);
    get().switchOff(done);
  },

  importOutside: async () => {
    const changes = await getOutsideChanges();
    if (changes.length === 0) return;

    changes.forEach(saveOutside);
    get().loadAlarms();
    // A sync from before this would undo it once the system is told
    await syncsDone();
    await outsideChangesSaved(
      Object.fromEntries(changes.map(({ id, revision }) => [id, revision]))
    );
  },
}));

/** The alarm with this ID, if there is one */
export const useAlarm = (id: string) =>
  useAlarmsStore((state) => state.alarms.find((alarm) => alarm.id === id));
