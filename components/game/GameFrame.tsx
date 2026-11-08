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
  const frame = useRef<HTMLIFrameElement>(null);
  const onDocRef = useRef(onDoc);
  useEffect(() => {
    onDocRef.current = onDoc;
  });
  const [scale, setScale] = useState(1);
  const srcDoc = buildSrcDoc({ html: snippet.html, css: snippet.css ?? "" });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Przy renderze na serwerze ramka może się wczytać przed hydratacją (onLoad przepada): sprawdzamy ją po montażu.
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (doc && doc.readyState === "complete" && doc.URL === "about:srcdoc") onDocRef.current?.(doc);
  }, []);

  return (
    <div ref={box} className={`gra-frame ${className}`} style={{ height: height * scale }}>
      <iframe
        ref={frame}
        sandbox={GAME_SANDBOX}
        srcDoc={srcDoc}
        title={title}
        referrerPolicy="no-referrer"
        style={{ width, height, transform: `scale(${scale})` }}
        onLoad={(e) => {
          const el = e.currentTarget;
          const doc = el.contentDocument;
          // Klik w link (`?sort=…`, `/serwis/…`) wczytuje do ramki inną stronę, np. samą grę z `noindex`:
          // takiego dokumentu nie sprawdzamy, tylko wracamy do kodu studenta.
          if (doc && doc.URL !== "about:srcdoc") {
            el.srcdoc = srcDoc;
            return;
          }
          if (doc && onDoc) onDoc(doc);
        }}
      />
    </div>
  );
}
