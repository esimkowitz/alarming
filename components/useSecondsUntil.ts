import { useEffect, useState } from 'react';

/** Counts down to a moment (Unix ms), or null if there is none. */
export function useSecondsUntil(deadline: number | null | undefined): number | null {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!deadline) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
