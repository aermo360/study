"use client";

import { useEffect, useRef, useState } from "react";
import { buildSrcDoc } from "@/lib/srcdoc";
import type { Snippet } from "@/lib/game/types";

/**
 * Podgląd kodu w grze. W odróżnieniu od DemoFrame (`sandbox=""`) ramka ma `allow-same-origin`, ale nadal
 * BEZ `allow-scripts`, `allow-forms` i nawigacji: kod studenta nie uruchomi JS ani nie wyśle formularza,
 * a strona gry może odczytać `getComputedStyle` i położenie elementów do sprawdzenia reguł.
 */
export const GAME_SANDBOX = "allow-same-origin";

type Props = {
  snippet: Snippet;
  /** Szerokość dokumentu w ramce (px). Ramka jest skalowana do kontenera, układ liczy się dla tej szerokości. */
  width?: number;
  height?: number;
  title: string;
  onDoc?: (doc: Document) => void;
  className?: string;
};

export function GameFrame({ snippet, width = 640, height = 360, title, onDoc, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const srcDoc = buildSrcDoc({ html: snippet.html, css: snippet.css ?? "" });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={box} className={`gra-frame ${className}`} style={{ height: height * scale }}>
      <iframe
        sandbox={GAME_SANDBOX}
        srcDoc={srcDoc}
        title={title}
        referrerPolicy="no-referrer"
        style={{ width, height, transform: `scale(${scale})` }}
        onLoad={(e) => {
          const doc = e.currentTarget.contentDocument;
          if (doc && onDoc) onDoc(doc);
        }}
      />
    </div>
  );
}
