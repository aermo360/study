"use client";

import { useEffect, useState } from "react";

/** Cel wskazówki: element z atrybutem data-coach="key", tytuł i tekst w dymku. */
export type CoachTarget = { key: string; title: string; text: string };

type Rect = { top: number; left: number; width: number; height: number };

/**
 * „Palec”: pulsująca obwódka wokół elementu, animowana dłoń i dymek z wyjaśnieniem. Śledzi element przy przewijaniu,
 * zamyka się po kliknięciu w element, „OK” albo Esc. W trybie przewodnika pokazuje „Dalej” i licznik.
 */
export function Coach({ target, onClose, tour }: { target: CoachTarget | null; onClose: () => void; tour?: { i: number; n: number; onNext: () => void } }) {
  const [rect, setRect] = useState<Rect | null>(null);
  const [missing, setMissing] = useState(false);
  const inTour = !!tour;

  useEffect(() => {
    if (!target) return;
    let raf = 0;
    let tries = 0;
    let el: HTMLElement | null = null;
    const find = () => document.querySelector<HTMLElement>(`[data-coach="${CSS.escape(target.key)}"]`);
    const tick = () => {
      if (!el || !el.isConnected) {
        el = find();
        if (el) el.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
      }
      if (el) {
        const r = el.getBoundingClientRect();
        setRect((old) => (old && old.top === r.top && old.left === r.left && old.width === r.width && old.height === r.height ? old : { top: r.top, left: r.left, width: r.width, height: r.height }));
        setMissing(false);
      } else if (++tries > 30) setMissing(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => {
      if (el && e.target instanceof Node && el.contains(e.target) && !inTour) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown, true);
      setRect(null);
    };
  }, [target, onClose, inTour]);

  if (!target) return null;
  const vw = typeof window === "undefined" ? 1200 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const pad = 8;
  const below = !rect || rect.top + rect.height + 190 < vh;
  const boxLeft = rect ? Math.max(12, Math.min(vw - 352, rect.left + rect.width / 2 - 170)) : vw / 2 - 170;
  const boxTop = rect ? (below ? rect.top + rect.height + 44 : Math.max(12, rect.top - 190)) : vh / 2 - 80;

  return (
    <div className="auto-coach" aria-live="polite">
      {rect && !missing && (
        <>
          <div className="auto-coach__ring" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
          <div className={`auto-coach__finger${below ? "" : " auto-coach__finger--up"}`} style={{ top: below ? rect.top + rect.height + 2 : rect.top - 40, left: rect.left + rect.width / 2 - 14 }} aria-hidden>
            {below ? "👆" : "👇"}
          </div>
        </>
      )}
      <div className="auto-coach__box" role="dialog" aria-label={target.title} style={{ top: boxTop, left: boxLeft }}>
        <strong>{target.title}</strong>
        <p>{missing ? "Tego elementu nie ma teraz na ekranie. Zamknij otwarte okno albo przewiń płótno i spróbuj jeszcze raz." : target.text}</p>
        <div className="auto-coach__actions">
          {tour && (
            <span className="gtm-small gtm-muted">
              {tour.i + 1} / {tour.n}
            </span>
          )}
          <span style={{ flex: 1 }} />
          {tour && tour.i + 1 < tour.n ? (
            <>
              <button type="button" className="gtm-btn gtm-btn--small" onClick={onClose}>
                Pomiń
              </button>
              <button type="button" className="gtm-btn gtm-btn--primary gtm-btn--small" onClick={tour.onNext}>
                Dalej
              </button>
            </>
          ) : (
            <button type="button" className="gtm-btn gtm-btn--primary gtm-btn--small" onClick={onClose}>
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
