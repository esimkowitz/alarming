import { create } from 'zustand';

import type { ScanTarget } from '../types';

interface NewCodeState {
  /** Scanned or made up, and waiting for a name */
  code: Pick<ScanTarget, 'type' | 'value'> | null;
  /** The one just saved, for the alarm that was waiting for it */
  addedId: string | null;
}

/** Not in the address of the next screen, where a scanned % or & would get lost. */
export const useNewCodeStore = create<NewCodeState>(() => ({ code: null, addedId: null }));
