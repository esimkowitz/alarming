import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { alarmsUsing } from '../codes/describe';
import { db, schema } from '../db';
import type { ScanTarget, ScanTargetType } from '../types';
import { useAlarmsStore } from './alarms';

interface TargetsState {
  targets: ScanTarget[];

  loadTargets: () => void;
  createTarget: (name: string, type: ScanTargetType, value: string) => ScanTarget;
  renameTarget: (id: string, name: string) => void;
  /** False if an alarm still needs it */
  deleteTarget: (id: string) => boolean;
}

export const useTargetsStore = create<TargetsState>((set, get) => ({
  targets: [],

  loadTargets: () => {
    const targets = db.select().from(schema.scanTargets).all();
    set({ targets });
  },

  createTarget: (name, type, value) => {
    const target: ScanTarget = {
      id: randomUUID(),
      name: name.trim(),
      type,
      value,
      createdAt: new Date().toISOString(),
    };

    db.insert(schema.scanTargets).values(target).run();
    set((state) => ({ targets: [...state.targets, target] }));
    return target;
  },

  renameTarget: (id, newName) => {
    const name = newName.trim();
    const target = get().targets.find((t) => t.id === id);
    if (!target || target.name === name) return;

    db.update(schema.scanTargets).set({ name }).where(eq(schema.scanTargets.id, id)).run();
    set((state) => ({
      targets: state.targets.map((t) => (t.id === id ? { ...t, name } : t)),
    }));
  },

  deleteTarget: (id) => {
    if (alarmsUsing({ id }, useAlarmsStore.getState().alarms).length > 0) return false;

    db.delete(schema.scanTargets).where(eq(schema.scanTargets.id, id)).run();
    set((state) => ({
      targets: state.targets.filter((t) => t.id !== id),
    }));
    return true;
  },
}));
