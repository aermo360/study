"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Stan interaktywnego elementu slajdu, wspólny dla wszystkich jego kopii w tej przeglądarce.
 * Każdy slajd jest zamontowany kilka razy (okno prezentacji, okno prelegenta i jego podgląd „następny”),
 * więc kliknięcie w jednym miejscu musi być widać w pozostałych. Kanał jest lokalny dla prezentacji
 * i przeglądarki: studenci oglądający te same slajdy u siebie niczego nie zmieniają na rzutniku.
 */
export function useSyncedState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState(initial);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const ch = new BroadcastChannel(`study-sync:${location.pathname}`);
    channel.current = ch;
    ch.onmessage = ({ data }: MessageEvent<{ key?: string; value?: unknown }>) => {
      if (data?.key === key) setValue(data.value as T);
    };
    return () => {
      ch.close();
      channel.current = null;
    };
  }, [key]);

  const set = (next: T) => {
    setValue(next);
    channel.current?.postMessage({ key, value: next });
  };
  return [value, set];
}
