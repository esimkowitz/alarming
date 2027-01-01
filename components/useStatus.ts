import { useCallback, useEffect, useState } from 'react';

import { useOnActive } from './useOnActive';

/**
 * Something the system decides, such as a permission. Asks again when the app comes back, as it may
 * have been changed in the system's settings.
 *
 * @param read - Must always be the same function
 * @returns Null until it is known, and a way to set what the system just answered
 */
export function useStatus<T>(read: () => Promise<T>) {
  const [status, setStatus] = useState<T | null>(null);

  const check = useCallback(() => void read().then(setStatus).catch(console.error), [read]);
  useEffect(check, [check]);
  useOnActive(check);

  return [status, setStatus] as const;
}
