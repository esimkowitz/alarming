import { dismissEarly, getSnoozes, type Snooze } from 'expo-alarm';
import { create } from 'zustand';

import { syncAlarms } from '../scheduling/alarms';
import { useAlarmsStore } from './alarms';
import { useMorningsStore } from './mornings';

interface SnoozesState {
  /** The alarms that are snoozed now (iOS) */
  snoozes: Snooze[];

  load: () => Promise<void>;
  /** End a snooze before it rings. An alarm with a challenge then asks for it. */
  dismiss: (alarmId: string) => Promise<void>;
}

export const useSnoozesStore = create<SnoozesState>((set, get) => ({
  snoozes: [],

  load: async () => {
    set({ snoozes: await getSnoozes() });
  },

  dismiss: async (alarmId) => {
    set({ snoozes: get().snoozes.filter((snooze) => snooze.alarmId !== alarmId) });
    try {
      await dismissEarly(alarmId);
      // A one-time alarm may be done now, which no event says
      const { alarms, switchOff } = useAlarmsStore.getState();
      switchOff(await syncAlarms(alarms));
      await useMorningsStore.getState().importLog();
    } finally {
      // Back in the list if it could not be dismissed
      await get().load();
    }
  },
}));
