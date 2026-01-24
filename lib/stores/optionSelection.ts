import { create } from 'zustand';

interface OptionSelectionState {
  fieldName: string | null;
  selectedValue: string | null;
  setSelection: (fieldName: string, value: string) => void;
  clear: () => void;
}

export const useOptionSelectionStore = create<OptionSelectionState>((set) => ({
  fieldName: null,
  selectedValue: null,
  setSelection: (fieldName, value) => set({ fieldName, selectedValue: value }),
  clear: () => set({ fieldName: null, selectedValue: null }),
}));
