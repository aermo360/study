"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Card, Field } from "@/components/panel/ui";
import { drawGroups, groupSizes, groupsAsText, parseList, type DrawMode } from "@/lib/draw";

/**
 * Losowanie dzieje się w przeglądarce: lista osób (dane osobowe) nie trafia na serwer.
 * Ostatnia lista i wynik są w localStorage, żeby przypadkowe odświeżenie strony nie kasowało losowania.
 */
const STORAGE_KEY = "study:losowacz:v1";

type Saved = {
  text: string;
  kind: DrawMode["kind"];
  count: number;
  size: number;
  remainder: "spread" | "extra";
  groups: string[][] | null;
};

const DEFAULTS: Saved = { text: "", kind: "groups", count: 4, size: 3, remainder: "spread", groups: null };

/** Kolor paska grupy z tokenów motywu, na zmianę. */
const STRIPES = ["var(--accent)", "var(--sky)", "var(--moss)", "var(--ink-2)"];

function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}
const people = (n: number) => `${n} ${plural(n, "osoba", "osoby", "osób")}`;
const groupsWord = (n: number) => `${n} ${plural(n, "grupa", "grupy", "grup")}`;

function loadSaved(): Saved {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Saved>) } : DEFAULTS;
  } catch {
    return DEFAULTS; // brak dostępu do localStorage albo uszkodzony wpis: zaczynamy od pustej listy
  }
}

const noSubscribe = () => () => {};

export function Losowacz() {
  // Zapisaną listę zna tylko przeglądarka, więc formularz renderujemy dopiero po stronie klienta.
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  return isClient ? <LosowaczForm /> : <Card i={1}><p className="text-sm text-muted">Wczytuję…</p></Card>;
}

function LosowaczForm() {
  const [s, setS] = useState<Saved>(loadSaved);
  const [drawId, setDrawId] = useState(0);
  const [copied, setCopied] = useState(false);
  const [full, setFull] = useState(false);

  // Widok rzutnika: nakładka na całe okno + próba pełnego ekranu przeglądarki.
  // Esc albo wyjście z pełnego ekranu zamyka nakładkę.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    const onFs = () => !document.fullscreenElement && setFull(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [full]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* pełny lub zablokowany storage: losowanie działa dalej */
    }
  }, [s]);

  const items = useMemo(() => parseList(s.text), [s.text]);
  const mode: DrawMode = s.kind === "groups" ? { kind: "groups", count: s.count } : { kind: "size", size: s.size, remainder: s.remainder };
  const preview = groupSizes(items.length, mode);
  const update = (patch: Partial<Saved>) => setS((prev) => ({ ...prev, ...patch }));

  function draw() {
    if (items.length === 0) return;
    update({ groups: drawGroups(items, mode) });
    setDrawId((n) => n + 1);
  }

  async function copy() {
    if (!s.groups) return;
    await navigator.clipboard.writeText(groupsAsText(s.groups));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function toggleFullscreen() {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } else {
      setFull(true);
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  const segBtn = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${active ? "bg-paper-2 text-ink shadow-[var(--shadow)] ring-1 ring-line" : "text-ink-2 hover:text-ink"}`;

  return (
    <>
      <Card i={1}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <Field label={`Lista (jedna osoba w wierszu)${items.length ? ` · ${people(items.length)}` : ""}`}>
            <textarea
              value={s.text}
              onChange={(e) => update({ text: e.target.value })}
              rows={12}
              spellCheck={false}
              placeholder={"Anna Nowak\nJan Kowalski\nOla Wiśniewska\n…\n\nMożna wkleić kolumnę z Excela, numerowaną listę albo nazwiska po przecinku."}
              className="input min-h-56 resize-y font-mono text-[0.85rem] leading-relaxed"
            />
          </Field>

          <div className="flex flex-col gap-5">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-ink-2">Dziel według</div>
              <div className="inline-flex gap-1 rounded-xl bg-paper-3 p-1" role="group" aria-label="Sposób podziału">
                <button type="button" aria-pressed={s.kind === "groups"} className={segBtn(s.kind === "groups")} onClick={() => update({ kind: "groups" })}>
                  Liczby grup
                </button>
                <button type="button" aria-pressed={s.kind === "size"} className={segBtn(s.kind === "size")} onClick={() => update({ kind: "size" })}>
                  Wielkości grupy
                </button>
              </div>
            </div>

            {s.kind === "groups" ? (
              <Field label="Ile grup?">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={s.count}
                  onChange={(e) => update({ count: Math.max(1, Number(e.target.value) || 1) })}
                  className="input num max-w-32"
                />
              </Field>
            ) : (
              <>
                <Field label="Ile osób w grupie?">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={s.size}
                    onChange={(e) => update({ size: Math.max(1, Number(e.target.value) || 1) })}
                    className="input num max-w-32"
                  />
                </Field>
                <fieldset className="grid gap-2 text-sm">
                  <legend className="mb-1.5 text-xs font-semibold text-ink-2">Gdy liczba osób nie dzieli się równo</legend>
                  <label className="flex items-start gap-2">
                    <input type="radio" name="remainder" checked={s.remainder === "spread"} onChange={() => update({ remainder: "spread" })} className="mt-1 accent-[var(--accent)]" />
                    <span>dołóż nadmiarowe osoby do grup <span className="text-muted">(np. 3, 3, 4)</span></span>
                  </label>
                  <label className="flex items-start gap-2">
                    <input type="radio" name="remainder" checked={s.remainder === "extra"} onChange={() => update({ remainder: "extra" })} className="mt-1 accent-[var(--accent)]" />
                    <span>utwórz z nich mniejszą grupę <span className="text-muted">(np. 3, 3, 3, 1)</span></span>
                  </label>
                </fieldset>
              </>
            )}

            <p className="text-sm text-muted" aria-live="polite">
              {items.length === 0
                ? "Wklej listę, żeby zobaczyć podział."
                : `${groupsWord(preview.length)}: ${preview.join(", ")} ${plural(preview[preview.length - 1] ?? 0, "osoba", "osoby", "osób")}`}
            </p>

            <div className="mt-auto flex flex-wrap gap-2">
              <button type="button" onClick={draw} disabled={items.length === 0} className="btn btn-accent disabled:opacity-50">
                {s.groups ? "Losuj ponownie" : "Losuj"}
              </button>
              {s.text && (
                <button type="button" onClick={() => update({ text: "", groups: null })} className="btn btn-ghost">
                  Wyczyść
                </button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {s.groups && (
        <div className={full ? "fixed inset-0 z-50 overflow-auto bg-paper p-6 sm:p-12" : ""}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className={`font-display ${full ? "text-4xl" : "text-xl"}`}>
              Wynik · {groupsWord(s.groups.length)}
            </h2>
            <div className="flex flex-wrap gap-2">
              {full && (
                <button type="button" onClick={draw} className="btn btn-accent">
                  Losuj ponownie
                </button>
              )}
              <button type="button" onClick={copy} className="btn btn-ghost btn-sm">
                {copied ? "Skopiowano ✓" : "Kopiuj jako tekst"}
              </button>
              <button type="button" onClick={toggleFullscreen} className="btn btn-ghost btn-sm">
                {full ? "Zamknij pełny ekran" : "Pełny ekran (rzutnik)"}
              </button>
            </div>
          </div>
          <ol key={drawId} className={`grid gap-4 ${full ? "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
            {s.groups.map((g, i) => (
              <li
                key={i}
                className="card rise relative overflow-hidden p-5"
                style={{ "--i": Math.min(i, 12) } as CSSProperties}
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: STRIPES[i % STRIPES.length] }} />
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h3 className={`font-display ${full ? "text-3xl" : "text-lg"}`}>Grupa {i + 1}</h3>
                  <span className={`text-muted ${full ? "text-base" : "text-xs"}`}>{people(g.length)}</span>
                </div>
                <ul className={`grid gap-1 ${full ? "text-2xl" : "text-sm"}`}>
                  {g.map((p, j) => (
                    <li key={j} className="break-words">
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
