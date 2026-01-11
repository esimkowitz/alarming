import { create } from 'zustand';

interface SoundSelectionState {
  selectedSoundId: string | null;
  setSelectedSoundId: (id: string) => void;
  clear: () => void;
}

export const useSoundSelectionStore = create<SoundSelectionState>((set) => ({
  selectedSoundId: null,
  setSelectedSoundId: (id) => set({ selectedSoundId: id }),
  clear: () => set({ selectedSoundId: null }),
}));
