"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { NotePart } from "@/lib/deck-notes";
import { UNIVERSITIES, nextUniversity, type UniversityCode } from "@/lib/universities";

// Scena projektu Claude Design (uni-slides.css): 1920 × 1080, skalowana do okna.
const STAGE_W = 1920;
const STAGE_H = 1080;
const MIN_FIT = 0.7;

// Telefon w pionie: zamiast pomniejszonej sceny 1920×1080 (tekst ~6 px) slajdy układają się
// jeden pod drugim w naturalnej szerokości, z typografią dla małego ekranu (app/slides.css).
const READING_QUERY = "(max-width: 700px) and (orientation: portrait)";

export type DeckSlide = { className: string; content: ReactNode };
type Theme = "light" | "dark";
type SyncMessage = { index?: number; uni?: UniversityCode; theme?: Theme };

/** Notatki ze slajdu (.slide-notes) jako akapity z etykietami i kodem — bez przenoszenia HTML między oknami. */
function readNotes(el: Element | null | undefined): NotePart[][] {
  if (!el) return [];
  const blocks = [...el.children];
  if (blocks.length === 0) {
    const text = el.textContent?.trim();
    return text ? [[{ kind: "text", text }]] : [];
  }
  return blocks
    .map((block): NotePart[] =>
      block.tagName === "P"
        ? [...block.childNodes].map((node) => ({
            kind: node.nodeName === "STRONG" ? "strong" : node.nodeName === "CODE" ? "code" : "text",
            text: node.textContent ?? "",
          }))
        : [{ kind: "text", text: block.textContent?.trim() ?? "" }],
    )
    .filter((parts) => parts.some((part) => part.text.trim()));
}

/** Notatki widzi tylko zalogowany właściciel prezentacji. Po zalogowaniu wracamy na ten sam slajd. */
function NotesLocked({ access }: { access: "login" | "other" }) {
  if (access === "other") return <span className="presenter-empty">Notatki widzi tylko właściciel tej prezentacji.</span>;
  return (
    <span className="presenter-empty">
      Notatki widzi zalogowany prowadzący.{" "}
      <a
        href="/login"
        onClick={(e) => {
          // Adres z numerem slajdu znany dopiero po kliknięciu.
          e.currentTarget.href = `/login?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`;
        }}
      >
        Zaloguj się
      </a>
    </span>
  );
}

function useReadingMode(enabled: boolean): boolean {
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const mq = window.matchMedia(READING_QUERY);
    const sync = () => setReading(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [enabled]);
  return enabled && reading;
}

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

/** Scena 1920×1080 skalowana do swojego kontenera (albo lista slajdów w trybie czytania). */
function Stage({
  slides,
  index,
  reading = false,
  fitKey,
  stageRef,
  onNavigate,
  withIds = false,
}: {
  slides: DeckSlide[];
  index: number;
  reading?: boolean;
  fitKey: string;
  stageRef?: RefObject<HTMLDivElement | null>;
  onNavigate?: (delta: number) => void;
  withIds?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const localStageRef = useRef<HTMLDivElement>(null);
  const ref = stageRef ?? localStageRef;
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(width / STAGE_W, height / STAGE_H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Dopasowanie po załadowaniu krojów i po zmianie skórki (inne kroje nagłówków = inne łamanie).
  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled && ref.current) fitSlides(ref.current, reading);
    });
    return () => {
      cancelled = true;
    };
  }, [fitKey, reading, ref]);

  // Tryb czytania: wszystkie slajdy są naraz na stronie, więc animacje stoją (CSS), dopóki slajd
  // nie wjedzie na ekran — dopiero wtedy dostaje data-inview i animacja rusza jak na rzutniku.
  useEffect(() => {
    const stage = ref.current;
    if (!reading || !stage) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-inview", "");
          io.unobserve(e.target);
        }
      },
      { threshold: 0.35 },
    );
    for (const s of stage.children) io.observe(s);
    return () => io.disconnect();
  }, [reading, ref]);

  return (
    <div className="deck-viewport" ref={viewportRef}>
      <div
        ref={ref}
        className="deck-stage"
        style={reading ? undefined : { width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}
        onClick={(e) => {
          // Linki, przyciski i pola (quiz, suwaki) obsługują klik same — nie przełączamy wtedy slajdu.
          if (!onNavigate || reading || (e.target as HTMLElement).closest("a, button, input, textarea, select, label, summary")) return;
          const rect = e.currentTarget.getBoundingClientRect();
          onNavigate(e.clientX > rect.left + rect.width / 2 ? 1 : -1);
        }}
      >
        {slides.map((slide, i) => (
          <section
            key={i}
            id={withIds ? String(i + 1) : undefined}
            className={`uni-slide ${slide.className}`}
            data-active={reading || i === index ? "" : undefined}
            aria-hidden={reading || i === index ? undefined : true}
            aria-label={`Slajd ${i + 1} z ${slides.length}`}
          >
            {slide.content}
          </section>
        ))}
      </div>
    </div>
  );
}

function useElapsed(): [string, () => void] {
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((now - start) / 1000));
  const label = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return [label, () => setStart(Date.now())];
}

export function Deck({
  slides,
  initialUni,
  initialTheme,
  view = "audience",
  autoPrint = false,
  notesAccess,
}: {
  slides: DeckSlide[];
  initialUni: UniversityCode;
  initialTheme: Theme;
  /** `?print=1`: po wczytaniu krojów i obrazków otwiera okno druku (zapis do PDF, 1 slajd = 1 strona). */
  autoPrint?: boolean;
  /** Czy strona ma notatki: "login" = trzeba się zalogować, "other" = prezentacja innego konta. */
  notesAccess: "yes" | "login" | "other";
  /** "presenter" = osobne okno prelegenta: bieżący i następny slajd, notatki, zegar. */
  view?: "audience" | "presenter";
}) {
  const presenterView = view === "presenter";
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [uni, setUni] = useState<UniversityCode>(initialUni);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [notesOverlay, setNotesOverlay] = useState(false);
  const [notes, setNotes] = useState<NotePart[][]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const reading = useReadingMode(!presenterView);
  const [elapsed, resetElapsed] = useElapsed();

  // Synchronizacja okna prezentacji i okna prelegenta (ta sama prezentacja, ta sama przeglądarka).
  useEffect(() => {
    const channel = new BroadcastChannel(`study-deck:${location.pathname}`);
    channelRef.current = channel;
    channel.onmessage = ({ data }: MessageEvent<SyncMessage>) => {
      if (typeof data.index === "number") {
        setIndex(data.index);
        history.replaceState(null, "", `${location.pathname}${location.search}#${data.index + 1}`);
      }
      if (data.uni) setUni(data.uni);
      if (data.theme) setTheme(data.theme);
    };
    return () => channel.close();
  }, []);
  const broadcast = (msg: SyncMessage) => channelRef.current?.postMessage(msg);

  const go = useCallback(
    (i: number) => {
      const next = Math.min(Math.max(i, 0), count - 1);
      setIndex(next);
      channelRef.current?.postMessage({ index: next } satisfies SyncMessage);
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
    url.searchParams.delete("print"); // odświeżenie strony nie otwiera druku drugi raz
    if (url.search !== before) history.replaceState(null, "", url);
  }, [uni, theme]);

  // Eksport do PDF: druk dopiero, gdy kroje są wczytane (dopasowanie slajdów zależy od łamania tekstu)
  // i wszystkie obrazki, także na niewidocznych slajdach, są pobrane.
  useEffect(() => {
    if (!autoPrint || presenterView) return;
    let cancelled = false;
    void (async () => {
      await document.fonts.ready;
      const imgs = [...(stageRef.current?.querySelectorAll("img") ?? [])];
      for (const img of imgs) img.loading = "eager";
      await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
      // Dwie klatki: najpierw dopasowanie slajdów (fitSlides po fonts.ready), potem druk.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!cancelled) window.print();
    })();
    return () => {
      cancelled = true;
    };
  }, [autoPrint, presenterView]);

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

  // Notatki bieżącego slajdu dla okna prelegenta (renderowane w slajdzie jako .slide-notes).
  useEffect(() => {
    if (!presenterView) return;
    const section = stageRef.current?.children[index];
    setNotes(readNotes(section?.querySelector(".slide-notes")));
  }, [index, presenterView]);

  const openPresenter = useCallback(() => {
    const url = new URL(location.href);
    url.searchParams.set("view", "presenter");
    const win = window.open(url, "study-presenter", "popup,width=1280,height=800");
    if (!win) setNotesOverlay((v) => !v); // okna zablokowane — notatki na slajdzie
  }, []);

  useEffect(() => {
    if (reading) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Strzałki i litery w polu (suwak, pole tekstowe) należą do pola, nie do nawigacji po slajdach.
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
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
        case "T": {
          const next = nextUniversity(uni);
          setUni(next);
          broadcast({ uni: next });
          break;
        }
        case "d":
        case "D": {
          const next: Theme = theme === "dark" ? "light" : "dark";
          setTheme(next);
          broadcast({ theme: next });
          break;
        }
        case "p":
        case "P":
          if (!presenterView) openPresenter();
          break;
        case "n":
        case "N":
          setNotesOverlay((v) => !v);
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
  }, [go, index, count, reading, uni, theme, presenterView, openPresenter]);

  const fitKey = `${uni}|${theme}`;

  if (presenterView) {
    return (
      <div className="deck deck-presenter-view" data-uni={uni} data-theme={theme}>
        <header className="presenter-bar">
          <span>
            Slajd <b>{index + 1}</b> / {count}
          </span>
          <button type="button" className="presenter-timer" onClick={resetElapsed} title="Kliknij, żeby wyzerować">
            {elapsed}
          </button>
          <span className="presenter-hint">←/→ slajdy · T uczelnia ({UNIVERSITIES[uni].short}) · D motyw</span>
        </header>
        <div className="presenter-main">
          <div className="presenter-current">
            <Stage slides={slides} index={index} fitKey={fitKey} stageRef={stageRef} onNavigate={(d) => go(index + d)} />
          </div>
          <div className="presenter-upnext">
            <div className="presenter-label">Następny</div>
            <div className="presenter-next">
              {index + 1 < count ? (
                <Stage slides={slides} index={index + 1} fitKey={fitKey} />
              ) : (
                <div className="presenter-end">Koniec prezentacji</div>
              )}
            </div>
          </div>
        </div>
        <aside className="presenter-side">
          <div className="presenter-label">Notatki</div>
          <div className="presenter-notes" key={index}>
            {notesAccess !== "yes" ? (
              <NotesLocked access={notesAccess} />
            ) : notes.length === 0 ? (
              <span className="presenter-empty">Brak notatek do tego slajdu.</span>
            ) : (
              notes.map((parts, i) => (
                <p key={i}>
                  {parts.map((part, j) =>
                    part.kind === "strong" ? <strong key={j}>{part.text}</strong> : part.kind === "code" ? <code key={j}>{part.text}</code> : part.text,
                  )}
                </p>
              ))
            )}
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div
      className={`deck ${notesOverlay && !reading ? "deck-presenter" : ""} ${reading ? "deck-reading" : ""}`}
      data-uni={uni}
      data-theme={theme}
    >
      <Stage
        slides={slides}
        index={index}
        reading={reading}
        fitKey={fitKey}
        stageRef={stageRef}
        onNavigate={(d) => go(index + d)}
        withIds
      />
      {notesOverlay && !reading && (
        <div className="deck-presenter-panel">
          Slajd {index + 1} / {count} · {UNIVERSITIES[uni].short} · ←/→ slajdy, P okno prelegenta, N notatki na slajdzie,
          T uczelnia, D motyw, F pełny ekran
          {notesAccess !== "yes" && (
            <>
              {" · "}
              <NotesLocked access={notesAccess} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
