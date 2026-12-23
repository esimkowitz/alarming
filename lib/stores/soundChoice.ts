import type { Alarm } from '../types';
import { createChoiceStore } from './choice';

export const useSoundChoiceStore = createChoiceStore<Pick<Alarm, 'soundId' | 'volume'>>();
