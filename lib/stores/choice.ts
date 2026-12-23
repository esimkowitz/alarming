import { create } from 'zustand';

interface ChoiceState<T> {
  choice: T | null;
  /** Start from what the alarm has now */
  open: (choice: T) => void;
  choose: (changes: Partial<T>) => void;
  /** Hands the choice over and forgets it, or the next alarm to be edited would get it too */
  take: () => T | null;
}

/** Carries a choice between the editor and a screen it opens. */
export const createChoiceStore = <T extends object>() =>
  create<ChoiceState<T>>((set, get) => ({
    choice: null,
    open: (choice) => set({ choice }),
    choose: (changes) => set(({ choice }) => ({ choice: choice && { ...choice, ...changes } })),
    take: () => {
      const { choice } = get();
      set({ choice: null });
      return choice;
    },
  }));
