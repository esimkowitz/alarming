import { create } from 'zustand';

import type { Alarm } from '../types';

type SoundChoice = Pick<Alarm, 'soundId' | 'volume'>;

interface SoundChoiceState {
  choice: SoundChoice | null;
  /** Start from what the alarm has now */
  open: (choice: SoundChoice) => void;
  choose: (changes: Partial<SoundChoice>) => void;
  /** Hands the choice over and forgets it, or the next alarm to be edited would get it too */
  take: () => SoundChoice | null;
}

/** Carries the sound and volume between the editor and the sound list. */
export const useSoundChoiceStore = create<SoundChoiceState>((set, get) => ({
  choice: null,
  open: (choice) => set({ choice }),
  choose: (changes) => set(({ choice }) => ({ choice: choice && { ...choice, ...changes } })),
  take: () => {
    const { choice } = get();
    set({ choice: null });
    return choice;
  },
}));
