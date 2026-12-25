import { asc, lt, sql } from 'drizzle-orm';
import { getWakeLog, removeFromWakeLog, type WakeEvent } from 'expo-alarm';
import { create } from 'zustand';

import { challengesFor } from '../challenges/choose';
import { db, schema } from '../db';
import { toDetails, type MorningDetails } from '../mornings/details';
import type { ChallengeResult } from '../types';
import { forgetTime, useAlarmsStore } from './alarms';

interface MorningsState {
  /** Oldest first */
  mornings: MorningDetails[];

  loadMornings: () => void;
  /** Copy what happened while the app may have been closed. */
  importLog: () => Promise<void>;
  deleteHistory: () => Promise<void>;
}

const { wakeLog } = schema;

/** Erases the names of alarms that were deleted long enough ago. Their mornings still count. */
function forgetDeletedAlarms(): void {
  db.update(wakeLog)
    .set({ alarmId: null, alarmLabel: null, forgetAt: null })
    .where(lt(wakeLog.forgetAt, Date.now()))
    .run();
}

function toRow(event: WakeEvent): typeof wakeLog.$inferInsert {
  const alarm = useAlarmsStore.getState().alarms.find(({ id }) => id === event.alarmId);
  const solved =
    event.kind === 'solved' && alarm ? challengesFor(alarm).at(event.number ?? 0) : undefined;
  const result: ChallengeResult | null = event.details ? JSON.parse(event.details) : null;
  return {
    id: event.id,
    morningId: event.morning,
    alarmId: event.alarmId,
    alarmLabel: event.label,
    kind: event.kind,
    at: Math.round(event.at),
    utcOffsetMinutes: event.utcOffsetMinutes,
    challenge: solved ? JSON.stringify({ type: solved.type, level: solved.level }) : null,
    fallback: result?.fallback ? JSON.stringify(result.fallback) : null,
    mistakes: result?.mistakes ?? null,
    forgetAt: alarm ? null : forgetTime(),
  };
}

export const useMorningsStore = create<MorningsState>((set, get) => ({
  mornings: [],

  loadMornings: () => {
    forgetDeletedAlarms();
    const log = db
      .select()
      .from(wakeLog)
      .orderBy(asc(wakeLog.at), sql`rowid`)
      .all();
    set({ mornings: toDetails(log) });
  },

  importLog: async () => {
    const events = await getWakeLog();
    if (events.length === 0) return;

    for (const event of events) {
      db.insert(wakeLog).values(toRow(event)).onConflictDoNothing().run();
    }
    get().loadMornings();
    await removeFromWakeLog(events.map(({ id }) => id));
  },

  deleteHistory: async () => {
    await removeFromWakeLog((await getWakeLog()).map(({ id }) => id));
    db.delete(wakeLog).run();
    set({ mornings: [] });
  },
}));
