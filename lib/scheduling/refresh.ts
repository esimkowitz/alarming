import { type AlarmSession, getSession } from 'expo-alarm';

import { useAlarmsStore } from '../stores/alarms';
import { useMorningsStore } from '../stores/mornings';
import { useSnoozesStore } from '../stores/snoozes';
import { syncAlarms } from './alarms';
import { isUnderWay } from './alarmScreen';

/** Save what Siri or Control Center did while the app was away, or does while it is open. */
export async function importOutside(): Promise<void> {
  await useAlarmsStore.getState().importCreated();
  await useAlarmsStore.getState().importChanges();
  await useAlarmsStore.getState().importSwitches();
}

/**
 * Bring the app and the system in line with each other.
 *
 * @param show - Opens the screen for what the engine says. Called before the sync too if an alarm
 *   is under way, since nobody should look for the button while the sync writes sounds.
 */
export async function refreshAlarms(show: (session: AlarmSession | null) => void): Promise<void> {
  // First, as the alarm that rings may be one the app does not know yet
  await importOutside();
  const session = await getSession();
  if (isUnderWay(session)) show(session);

  const { alarms, switchOff } = useAlarmsStore.getState();
  switchOff(await syncAlarms(alarms));
  show(await getSession());
  await useSnoozesStore.getState().load();
  await useMorningsStore.getState().importLog();
}
