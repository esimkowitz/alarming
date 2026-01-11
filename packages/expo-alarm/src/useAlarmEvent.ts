import { useEffect, useCallback } from 'react';
import { requireNativeModule } from 'expo-modules-core';
import type { EventSubscription } from 'expo-modules-core';
import type { AlarmFiredEvent } from './ExpoAlarm.types';

const ExpoAlarmModule = requireNativeModule<{
  addListener(
    eventName: 'onAlarmFired',
    listener: (event: AlarmFiredEvent) => void
  ): EventSubscription;
}>('ExpoAlarm');

/**
 * React hook to listen for alarm fired events.
 *
 * @example
 * ```tsx
 * useAlarmEvent((event) => {
 *   console.log('Alarm fired:', event.id);
 *   router.push(`/ringing/${event.id}`);
 * });
 * ```
 */
export function useAlarmEvent(callback: (event: AlarmFiredEvent) => void): void {
  // Memoize callback to avoid re-subscribing on every render
  const stableCallback = useCallback(callback, [callback]);

  useEffect(() => {
    const subscription = ExpoAlarmModule.addListener('onAlarmFired', stableCallback);
    return () => subscription.remove();
  }, [stableCallback]);
}
