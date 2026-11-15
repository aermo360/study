"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ALL_HOURS } from "@/lib/ads/platforms/tiktok";
import { useTx } from "../i18n";
import { ttDays } from "./labels";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

/**
 * Siatka dayparting 7 × 24 jak w kreatorze TikToka. Mysz i dotyk: klik albo przeciągnięcie zaznacza godziny,
 * przeciągnięcie od zaznaczonej komórki odznacza. Klawiatura: strzałki przesuwają kursor, spacja/Enter przełącza godzinę.
 * Nagłówek dnia przełącza całą dobę, nagłówek godziny tę godzinę we wszystkie dni. Godzina = dzień × 24 + godzina (czas konta).
 */
export function DaypartGrid({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const paint = useRef<null | boolean>(null);
  const [cursor, setCursor] = useState(0);
  const grid = useRef<HTMLTableElement>(null);
  const set = new Set(value);
  const t = useTx();
  const DAYS = ttDays(t);

  // Koniec przeciągania także wtedy, gdy przycisk puszczono poza siatką.
  useEffect(() => {
    const stop = () => (paint.current = null);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const apply = (slot: number, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(slot);
    else next.delete(slot);
    onChange(sorted(next));
  };
  const toggleMany = (slots: number[]) => {
    const all = slots.every((x) => set.has(x));
    const next = new Set(set);
    for (const x of slots) {
      if (all) next.delete(x);
      else next.add(x);
    }
    onChange(sorted(next));
  };
  const focusCell = (slot: number) => {
    setCursor(slot);
    grid.current?.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLTableCellElement>, slot: number) => {
    const day = Math.floor(slot / 24);
    const h = slot % 24;
    const to: Record<string, number> = {
      ArrowRight: day * 24 + Math.min(23, h + 1),
      ArrowLeft: day * 24 + Math.max(0, h - 1),
      ArrowDown: Math.min(6, day + 1) * 24 + h,
      ArrowUp: Math.max(0, day - 1) * 24 + h,
      Home: day * 24,
      End: day * 24 + 23,
    };
    if (e.key in to) {
      e.preventDefault();
      focusCell(to[e.key]);
      // Shift + strzałka: zaznacza po drodze (jak przeciąganie myszą).
      if (e.shiftKey) apply(to[e.key], true);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      apply(slot, !set.has(slot));
    }
  };

  return (
    <div className="tt-daypart">
      <div className="ads-row">
        <button type="button" className="tt-link" onClick={() => onChange(ALL_HOURS)}>
          {t("Zaznacz wszystko")}
        </button>
        <button type="button" className="tt-link" onClick={() => onChange([])}>
          {t("Wyczyść")}
        </button>
      </div>
      <table ref={grid} role="grid" aria-label={t("Godziny emisji: dni tygodnia i godziny")}>
        <thead>
          <tr>
            <th rowSpan={2}>{t("Dzień / godz.")}</th>
            <th colSpan={12}>00:00–12:00</th>
            <th colSpan={12}>12:00–24:00</th>
          </tr>
          <tr>
            {HOURS.map((h) => (
              <th key={h} className="tt-daypart__h">
                <button type="button" className="tt-daypart__hbtn" onClick={() => toggleMany(DAYS.map((_, d) => d * 24 + h))} aria-label={t("Zaznacz lub odznacz godzinę {h}:00 we wszystkie dni", { h })}>
                  {h}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, day) => (
            <tr key={d}>
              <th>
                <button type="button" className="tt-link" onClick={() => toggleMany(HOURS.map((h) => day * 24 + h))} aria-label={t("Zaznacz lub odznacz cały dzień: {day}", { day: d })}>
                  {d}
                </button>
              </th>
              {HOURS.map((h) => {
                const slot = day * 24 + h;
                const on = set.has(slot);
                return (
                  <td
                    key={h}
                    data-slot={slot}
                    className={on ? "is-on" : ""}
                    role="gridcell"
                    aria-selected={on}
                    aria-label={`${d} ${h}:00–${h + 1}:00`}
                    tabIndex={slot === cursor ? 0 : -1}
                    onFocus={() => setCursor(slot)}
                    onKeyDown={(e) => onKey(e, slot)}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.preventDefault();
                      // Dotyk „przechwytuje” wskaźnik na pierwszej komórce; zwalniamy go, żeby przeciąganie działało dalej.
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                      setCursor(slot);
                      paint.current = !on;
                      apply(slot, !on);
                    }}
                    onPointerEnter={(e) => {
                      if (paint.current === null) return;
                      if (!(e.buttons & 1)) return void (paint.current = null);
                      if (on !== paint.current) apply(slot, paint.current);
                    }}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="ads-muted">
        {t("Przeciągnij myszą albo palcem, żeby zaznaczyć godziny. Klawiatura: strzałki i spacja. Kliknij dzień albo godzinę, żeby zaznaczyć cały wiersz lub kolumnę. Wybrano {n} z 168 godzin.", { n: value.length })}
      </p>
    </div>
  );
}
