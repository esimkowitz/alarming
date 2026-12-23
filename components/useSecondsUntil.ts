import { useEffect, useState } from 'react';

/** Counts down to a moment, or null if there is none. */
export function useSecondsUntil(deadline: string | null | undefined): number | null {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!deadline) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline) return null;
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000));
}
