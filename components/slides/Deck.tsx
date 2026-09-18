"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { UNIVERSITIES, nextUniversity, type UniversityCode } from "@/lib/universities";
import { UniLogo } from "./UniLogo";

const STAGE_W = 1280;
const STAGE_H = 720;

function slideFromHash(count: number): number {
  const n = Number.parseInt(window.location.hash.slice(1), 10);
  return Number.isFinite(n) ? Math.min(Math.max(n - 1, 0), count - 1) : 0;
}

export function Deck({
  title,
  slides,
  initialUni,
}: {
  title: string;
  slides: ReactNode[];
  initialUni: UniversityCode;
}) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [uni, setUni] = useState<UniversityCode>(initialUni);
  const [presenter, setPresenter] = useState(false);
  const [scale, setScale] = useState(1);
  const viewportRef = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (i: number) => {
      const next = Math.min(Math.max(i, 0), count - 1);
      setIndex(next);
      history.replaceState(null, "", `${location.pathname}${location.search}#${next + 1}`);
    },
    [count],
  );

  const switchUni = useCallback(() => setUni(nextUniversity), []);

  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("uni") === uni) return;
    url.searchParams.set("uni", uni);
    history.replaceState(null, "", url);
  }, [uni]);

  useEffect(() => {
    const sync = () => setIndex(slideFromHash(count));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [count]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(width / STAGE_W, height / STAGE_H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [presenter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
        case " ":
          e.preventDefault();
          go(index + 1);
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          go(index - 1);
          break;
        case "Home":
          go(0);
          break;
        case "End":
          go(count - 1);
          break;
        case "t":
        case "T":
          switchUni();
          break;
        case "p":
        case "P":
          setPresenter((v) => !v);
          break;
        case "f":
        case "F":
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, count, switchUni]);

  return (
    <div className={`deck ${presenter ? "deck-presenter" : ""}`} data-uni={uni}>
      <div className="deck-viewport" ref={viewportRef}>
        <div
          className="deck-stage"
          style={{ width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}
          onClick={(e) => go(e.clientX > window.innerWidth / 2 ? index + 1 : index - 1)}
        >
          {slides.map((slide, i) => (
            <section key={i} className="slide" hidden={i !== index} aria-label={`Slajd ${i + 1}`}>
              <div className="slide-body">{slide}</div>
              <footer className="slide-footer">
                <UniLogo />
                <span>{title}</span>
                <span>
                  {i + 1} / {count}
                </span>
              </footer>
            </section>
          ))}
        </div>
      </div>
      {presenter && (
        <div className="deck-presenter-panel">
          <div className="deck-presenter-meta">
            Slajd {index + 1} / {count} · {UNIVERSITIES[uni].short} · ←/→ nawigacja, T skórka, P prelegent, F pełny ekran
          </div>
        </div>
      )}
    </div>
  );
}
