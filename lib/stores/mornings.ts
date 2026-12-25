import { asc, lt, sql } from 'drizzle-orm';
import {
  getMotionStatus,
  getWakeLog,
  MOTION_KEPT_MS,
  MOTION_WAIT_MS,
  readMotion,
  removeFromWakeLog,
  setStreak,
  type WakeEvent,
} from 'expo-alarm';
import { create } from 'zustand';

import { challengesFor } from '../challenges/choose';
import { db, schema } from '../db';
import { toDetails, type MorningDetails } from '../mornings/details';
import { toDays, widgetStreak } from '../mornings/stats';
import type { ChallengeResult } from '../types';
import { forgetTime, useAlarmsStore } from './alarms';

interface MorningsState {
  /** Oldest first */
  mornings: MorningDetails[];

  loadMornings: () => void;
  /** Copy what happened while the app may have been closed. */
  importLog: () => Promise<void>;
  /** Look at the phone's motion after the last mornings, if the user allowed it (iOS). */
  importMotion: () => Promise<void>;
  deleteHistory: () => Promise<void>;
}

const { morningMotion, wakeLog } = schema;

const tellWidgets = (mornings: MorningDetails[]) =>
  void setStreak(widgetStreak(toDays(mornings))).catch(console.error);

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
    const mornings = toDetails(log, db.select().from(morningMotion).all());
    set({ mornings });
    tellWidgets(mornings);
  },

  importLog: async () => {
    const events = await getWakeLog();
    if (events.length > 0) {
      for (const event of events) {
        db.insert(wakeLog).values(toRow(event)).onConflictDoNothing().run();
      }
      get().loadMornings();
      await removeFromWakeLog(events.map(({ id }) => id));
    }
    // Also for a morning copied before, when it was too early to tell
    await get().importMotion();
  },

  importMotion: async () => {
    if ((await getMotionStatus()) !== 'authorized') return;

    const now = Date.now();
    const due = get().mornings.filter(
      ({ rangAt, upAt, motion }) =>
        !motion && upAt !== null && rangAt >= now - MOTION_KEPT_MS && upAt <= now - MOTION_WAIT_MS
    );
    if (due.length === 0) return;

    for (const { id, rangAt, upAt } of due) {
      try {
        const result = await readMotion(rangAt, upAt!);
        // The history may have been deleted meanwhile
        if (!get().mornings.some((morning) => morning.id === id)) continue;
        db.insert(morningMotion)
          .values({ morningId: id, ...result, checkedAt: now })
          .onConflictDoNothing()
          .run();
      } catch (error) {
        console.error(error); // Tried again next time
      }
    }
    get().loadMornings();
  },

  deleteHistory: async () => {
    await removeFromWakeLog((await getWakeLog()).map(({ id }) => id));
    db.delete(wakeLog).run();
    db.delete(morningMotion).run();
    set({ mornings: [] });
    tellWidgets([]);
  },
}));
