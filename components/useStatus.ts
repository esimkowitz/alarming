import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Something the system decides, such as a permission. Asks again when the app comes back, as it may
 * have been changed in the system's settings.
 *
 * @param read - Must always be the same function
 * @returns Null until it is known, and a way to set what the system just answered
 */
export function useStatus<T>(read: () => Promise<T>) {
  const [status, setStatus] = useState<T | null>(null);

  useEffect(() => {
    const check = () => void read().then(setStatus).catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => appState.remove();
  }, [read]);

  return [status, setStatus] as const;
}
