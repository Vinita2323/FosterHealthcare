import { useEffect, useState } from 'react';

/** Seconds left until `targetMs` (a timestamp), counting down once a second. null when there is no target. */
export const useCountdown = (targetMs) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetMs) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetMs]);
  return targetMs ? Math.max(0, Math.ceil((targetMs - now) / 1000)) : null;
};

export const mmss = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The current time, refreshed every `everyMs` so "Starts in…" and Join buttons stay correct. */
export const useNow = (everyMs = 30000) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
};
