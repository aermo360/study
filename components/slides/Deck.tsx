"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { UNIVERSITIES, nextUniversity, type UniversityCode } from "@/lib/universities";

// Scena projektu Claude Design (uni-slides.css): 1920 × 1080, skalowana do okna.
const STAGE_W = 1920;
const STAGE_H = 1080;

export type DeckSlide = { className: string; content: ReactNode };

// Telefon w pionie: zamiast pomniejszonej sceny 1920×1080 (tekst ~6 px) slajdy układają się
// jeden pod drugim w naturalnej szerokości, z typografią dla małego ekranu (app/slides.css).
const READING_QUERY = "(max-width: 700px) and (orientation: portrait)";

function useReadingMode(): boolean {
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(READING_QUERY);
    const sync = () => setReading(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reading;
}
type Theme = "light" | "dark";

const MIN_FIT = 0.7;

/**
 * Za wysoka treść slajdu (np. długi listing) jest proporcjonalnie pomniejszana (CSS zoom na
 * dzieciach .uni-slide__body), zamiast nachodzić na stopkę. Minimum 70%, potem zostaje przycięta.
 */
function fitSlides(stage: HTMLElement, reading: boolean) {
  for (const section of stage.querySelectorAll<HTMLElement>(":scope > section")) {
    const body = section.querySelector<HTMLElement>(".uni-slide__body");
    if (!body) continue;
    if (reading) {
      // W trybie czytania slajd rośnie z treścią — bez pomniejszania.
      for (const c of body.children) (c as HTMLElement).style.zoom = "";
      continue;
    }
    const wasActive = section.hasAttribute("data-active");
    section.setAttribute("data-active", "");
    // Nagłówek slajdu zostaje w pełnym rozmiarze; pomniejszamy tylko treść pod nim.
    const children = ([...body.children] as HTMLElement[]).filter(
      (c, i) => !c.classList.contains("uni-slide__head") && !(i === 0 && c.tagName === "H2"),
    );
    children.forEach((c) => (c.style.zoom = ""));
    let zoom = 1;
    for (let pass = 0; pass < 5 && body.scrollHeight > body.clientHeight + 1; pass++) {
      zoom = Math.max(MIN_FIT, zoom * (body.clientHeight / body.scrollHeight) * 0.99);
      children.forEach((c) => (c.style.zoom = String(zoom)));
      if (zoom === MIN_FIT) break;
    }
    if (!wasActive) section.removeAttribute("data-active");
  }
}

function slideFromHash(count: number): number {
  const n = Number.parseInt(window.location.hash.slice(1), 10);
  return Number.isFinite(n) ? Math.min(Math.max(n - 1, 0), count - 1) : 0;
}

export function Deck({
  slides,
  initialUni,
  initialTheme,
}: {
  slides: DeckSlide[];
  initialUni: UniversityCode;
  initialTheme: Theme;
}) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [uni, setUni] = useState<UniversityCode>(initialUni);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [presenter, setPresenter] = useState(false);
  const [scale, setScale] = useState(1);
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reading = useReadingMode();

  const go = useCallback(
    (i: number) => {
      const next = Math.min(Math.max(i, 0), count - 1);
      setIndex(next);
      history.replaceState(null, "", `${location.pathname}${location.search}#${next + 1}`);
    },
    [count],
  );

  // Skórka i motyw w adresie, żeby link otwierał prezentację w tym samym wyglądzie.
  useEffect(() => {
    const url = new URL(location.href);
    const before = url.search;
    url.searchParams.set("uni", uni);
    if (theme === "dark") url.searchParams.set("theme", "dark");
    else url.searchParams.delete("theme");
    if (url.search !== before) history.replaceState(null, "", url);
  }, [uni, theme]);

  // Dopasowanie po załadowaniu krojów i po zmianie skórki (inne kroje nagłówków = inne łamanie).
  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled && stageRef.current) fitSlides(stageRef.current, reading);
    });
    return () => {
      cancelled = true;
    };
  }, [uni, theme, reading]);

  // W trybie czytania link z #numerem przewija do slajdu.
  useEffect(() => {
    if (!reading) return;
    let cancelled = false;
    void document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (cancelled || !location.hash) return;
        stageRef.current?.children[slideFromHash(count)]?.scrollIntoView({ block: "start" });
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [reading, count]);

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
    if (reading) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          e.preventDefault();
          go(index + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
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
          setUni(nextUniversity);
          break;
        case "d":
        case "D":
          setTheme((t) => (t === "dark" ? "light" : "dark"));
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
  }, [go, index, count, reading]);

  return (
    <div
      className={`deck ${presenter && !reading ? "deck-presenter" : ""} ${reading ? "deck-reading" : ""}`}
      data-uni={uni}
      data-theme={theme}
    >
      <div className="deck-viewport" ref={viewportRef}>
        <div
          ref={stageRef}
          className="deck-stage"
          style={
            reading
              ? undefined
              : { width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }
          }
          onClick={(e) => {
            if (reading || (e.target as HTMLElement).closest("a, button")) return;
            go(e.clientX > window.innerWidth / 2 ? index + 1 : index - 1);
          }}
        >
          {slides.map((slide, i) => (
            <section
              key={i}
              id={String(i + 1)}
              className={`uni-slide ${slide.className}`}
              data-active={reading || i === index ? "" : undefined}
              aria-label={`Slajd ${i + 1} z ${count}`}
            >
              {slide.content}
            </section>
          ))}
        </div>
      </div>
      {presenter && !reading && (
        <div className="deck-presenter-panel">
          Slajd {index + 1} / {count} · {UNIVERSITIES[uni].short} · {theme === "dark" ? "ciemny" : "jasny"} · ←/→
          slajdy, T uczelnia, D tryb ciemny, P prelegent, F pełny ekran
        </div>
      )}
    </div>
  );
}
