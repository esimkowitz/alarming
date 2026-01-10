import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db';
import type { ScanTarget, ScanTargetType } from '../types';

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

interface TargetsState {
  targets: ScanTarget[];
  isLoading: boolean;

  // Actions
  loadTargets: () => void;
  createTarget: (name: string, type: ScanTargetType, value: string) => ScanTarget;
  updateTarget: (id: string, updates: Partial<Pick<ScanTarget, 'name'>>) => void;
  deleteTarget: (id: string) => void;
  getTargetsByIds: (ids: string[]) => ScanTarget[];
}

export const useTargetsStore = create<TargetsState>((set, get) => ({
  targets: [],
  isLoading: true,

  loadTargets: () => {
    const targets = db.select().from(schema.scanTargets).all();
    set({ targets, isLoading: false });
  },

  createTarget: (name, type, value) => {
    const now = new Date().toISOString();
    const id = generateId();

    const target: ScanTarget = {
      id,
      name,
      type,
      value,
      createdAt: now,
    };

    db.insert(schema.scanTargets).values(target).run();
    set((state) => ({ targets: [...state.targets, target] }));
    return target;
  },

  updateTarget: (id, updates) => {
    const currentTarget = get().targets.find((t) => t.id === id);
    if (!currentTarget) return;

    const updatedTarget: ScanTarget = {
      ...currentTarget,
      ...updates,
    };

    db.update(schema.scanTargets)
      .set(updatedTarget)
      .where(eq(schema.scanTargets.id, id))
      .run();

    set((state) => ({
      targets: state.targets.map((t) => (t.id === id ? updatedTarget : t)),
    }));
  },

  deleteTarget: (id) => {
    db.delete(schema.scanTargets).where(eq(schema.scanTargets.id, id)).run();
    set((state) => ({
      targets: state.targets.filter((t) => t.id !== id),
    }));
  },

  getTargetsByIds: (ids) => {
    return get().targets.filter((t) => ids.includes(t.id));
  },
}));
