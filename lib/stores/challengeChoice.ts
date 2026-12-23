import type { Alarm } from '../types';
import { createChoiceStore } from './choice';

export const useChallengeChoiceStore = createChoiceStore<Pick<Alarm, 'challenges'>>();
