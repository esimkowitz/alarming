import { create } from 'zustand';

import type { ScanTarget } from '../types';

interface NewCodeState {
  /** Scanned or made up, and waiting for a name */
  code: Pick<ScanTarget, 'type' | 'value'> | null;
}

/** Not in the address of the next screen, where a scanned % or & would get lost. */
export const useNewCodeStore = create<NewCodeState>(() => ({ code: null }));
