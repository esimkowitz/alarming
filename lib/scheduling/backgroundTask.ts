import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { db, schema } from '../db';
import { parseAlarm } from '../types';
import { rescheduleAllAlarms } from './alarms';

const ALARM_REFRESH_TASK = 'ALARM_REFRESH_TASK';

/**
 * Background task that refreshes the alarm notification schedule.
 * This ensures notifications stay scheduled even if the app hasn't been opened.
 */
TaskManager.defineTask(ALARM_REFRESH_TASK, async () => {
  try {
    // Load alarms directly from database (store may not be available)
    const dbAlarms = db.select().from(schema.alarms).all();
    const alarms = dbAlarms.map(parseAlarm);

    // Reschedule all alarms
    await rescheduleAllAlarms(alarms);

    console.log('[BackgroundTask] Alarm schedule refreshed');
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.error('[BackgroundTask] Failed to refresh alarm schedule:', error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Register the background task.
 * Call this on app launch.
 */
export async function registerBackgroundFetch(): Promise<void> {
  if (Platform.OS !== 'ios') {
    return;
  }

  try {
    // Check if already registered
    const isRegistered = await TaskManager.isTaskRegisteredAsync(ALARM_REFRESH_TASK);
    if (isRegistered) {
      console.log('[BackgroundTask] Already registered');
      return;
    }

    await BackgroundTask.registerTaskAsync(ALARM_REFRESH_TASK, {
      minimumInterval: 15, // minutes (minimum allowed by iOS)
    });

    console.log('[BackgroundTask] Registered successfully');
  } catch (error) {
    console.error('[BackgroundTask] Failed to register:', error);
  }
}

/**
 * Unregister the background task.
 */
export async function unregisterBackgroundFetch(): Promise<void> {
  if (Platform.OS !== 'ios') {
    return;
  }

  try {
    await BackgroundTask.unregisterTaskAsync(ALARM_REFRESH_TASK);
    console.log('[BackgroundTask] Unregistered');
  } catch (error) {
    console.error('[BackgroundTask] Failed to unregister:', error);
  }
}

/**
 * Get the status of background task availability.
 */
export async function getBackgroundFetchStatus(): Promise<BackgroundTask.BackgroundTaskStatus | null> {
  return BackgroundTask.getStatusAsync();
}
