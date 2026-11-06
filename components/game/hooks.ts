"use client";

import { useEffect, useState } from "react";

/** Bieżący czas odświeżany co `ms` (0 przed pierwszym tyknięciem). Czas jest w stanie, nie liczony w renderze. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [ms]);
  return now;
}

/** Sekundy do końca: ostatnia wartość z serwera minus czas od jej odebrania. */
export function secondsLeft(running: boolean, base: { at: number; remaining: number }, now: number): number {
  if (!running || !now || !base.at) return base.remaining;
  return base.remaining - (now - base.at) / 1000;
}
