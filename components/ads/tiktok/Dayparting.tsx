"use client";

import { useRef } from "react";
import { DAYS } from "./labels";

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/**
 * Siatka dayparting 7 × 24 jak w kreatorze TikToka: klik albo przeciągnięcie zaznacza godziny,
 * przeciągnięcie od zaznaczonej komórki odznacza. Godzina = dzień × 24 + godzina (czas konta).
 */
export function DaypartGrid({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const paint = useRef<null | boolean>(null);
  const set = new Set(value);
  const apply = (slot: number, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(slot);
    else next.delete(slot);
    onChange([...next].sort((a, b) => a - b));
  };
  const toggleRow = (day: number) => {
    const slots = HOURS.map((h) => day * 24 + h);
    const all = slots.every((x) => set.has(x));
    const next = new Set(set);
    for (const x of slots) {
      if (all) next.delete(x);
      else next.add(x);
    }
    onChange([...next].sort((a, b) => a - b));
  };
  return (
    <div className="tt-daypart" onMouseLeave={() => (paint.current = null)} onMouseUp={() => (paint.current = null)}>
      <table>
        <thead>
          <tr>
            <th rowSpan={2}>Dzień / godz.</th>
            <th colSpan={12}>00:00–12:00</th>
            <th colSpan={12}>12:00–24:00</th>
          </tr>
          <tr>
            {HOURS.map((h) => (
              <th key={h} className="tt-daypart__h">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, day) => (
            <tr key={d}>
              <th>
                <button type="button" className="tt-link" onClick={() => toggleRow(day)} title={`Zaznacz lub odznacz cały dzień: ${d}`}>
                  {d}
                </button>
              </th>
              {HOURS.map((h) => {
                const slot = day * 24 + h;
                const on = set.has(slot);
                return (
                  <td
                    key={h}
                    className={on ? "is-on" : ""}
                    role="checkbox"
                    aria-checked={on}
                    aria-label={`${d} ${h}:00`}
                    tabIndex={-1}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      paint.current = !on;
                      apply(slot, !on);
                    }}
                    onMouseEnter={() => {
                      if (paint.current !== null && on !== paint.current) apply(slot, paint.current);
                    }}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="ads-muted">Przeciągnij myszą, żeby zaznaczyć godziny. Kliknij dzień, żeby zaznaczyć całą dobę. Wybrano {value.length} z 168 godzin.</p>
    </div>
  );
}
