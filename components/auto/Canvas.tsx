"use client";

import { MODULE_DEFS, moduleTitle } from "@/lib/auto/modules";
import type { Link, Module, Run, Scenario } from "@/lib/auto/model";
import { ModuleIcon } from "./ui";

const COL = 190;
const ROW = 150;
const PAD_X = 90;
const PAD_Y = 90;

export type Pos = { x: number; y: number };

/** Układ drzewa od lewej do prawej: głębokość = kolumna, liście po kolei w wierszach, rodzic w środku dzieci. */
export function layout(s: Scenario): { pos: Map<number, Pos>; width: number; height: number } {
  const pos = new Map<number, Pos>();
  const children = (id: number) =>
    s.links
      .filter((l) => l.from === id)
      .map((l) => l.to)
      .sort((a, b) => a - b);
  const targets = new Set(s.links.map((l) => l.to));
  const roots = s.modules.filter((m) => !targets.has(m.id)).sort((a, b) => (MODULE_DEFS[b.type]?.trigger ? 1 : 0) - (MODULE_DEFS[a.type]?.trigger ? 1 : 0) || a.id - b.id);
  let row = 0;
  const seen = new Set<number>();
  const place = (id: number, depth: number): number => {
    if (seen.has(id)) return pos.get(id)?.y ?? 0;
    seen.add(id);
    const kids = children(id);
    let y: number;
    if (!kids.length) y = row++;
    else {
      const ys = kids.map((k) => place(k, depth + 1));
      y = (ys[0] + ys[ys.length - 1]) / 2;
    }
    pos.set(id, { x: depth, y });
    return y;
  };
  for (const r of roots) {
    place(r.id, 0);
    row += 0.4;
  }
  let maxX = 0;
  let maxY = 0;
  for (const [id, p] of pos) {
    const q = { x: PAD_X + p.x * COL, y: PAD_Y + p.y * ROW };
    pos.set(id, q);
    maxX = Math.max(maxX, q.x);
    maxY = Math.max(maxY, q.y);
  }
  return { pos, width: maxX + PAD_X + 120, height: maxY + PAD_Y + 40 };
}

function linkPath(a: Pos, b: Pos): string {
  const mx = (a.x + b.x) / 2;
  return `M ${a.x + 34} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x - 34} ${b.y}`;
}

/** Operacje modułu w ostatnim przebiegu (liczba wykonań i czy były błędy). */
export function bubbles(run: Run | null): Map<number, { ops: number; errors: number }> {
  const out = new Map<number, { ops: number; errors: number }>();
  for (const t of run?.traces ?? []) {
    const b = out.get(t.module) ?? { ops: 0, errors: 0 };
    b.ops++;
    if (t.error) b.errors++;
    out.set(t.module, b);
  }
  return out;
}

export function Canvas({
  scenario,
  selected,
  run,
  onOpen,
  onAddAfter,
  onLink,
  onBubble,
  runKey = 0,
}: {
  scenario: Scenario;
  selected: number | null;
  run: Run | null;
  /** Numer przebiegu: każdy nowy przebieg odtwarza animację baniek i przepływu. */
  runKey?: number;
  onOpen: (id: number) => void;
  onAddAfter: (id: number) => void;
  onLink: (l: Link) => void;
  onBubble: (id: number) => void;
}) {
  const { pos, width, height } = layout(scenario);
  const ops = bubbles(run);
  const hasNext = new Set(scenario.links.map((l) => l.from));
  return (
    <div className="auto-canvas" role="region" aria-label="Scenariusz">
      <div className="auto-canvas__inner" style={{ width: Math.max(width, 600), height: Math.max(height, 320) }}>
        <svg className="auto-canvas__links" width={Math.max(width, 600)} height={Math.max(height, 320)} aria-hidden>
          {scenario.links.map((l) => {
            const a = pos.get(l.from);
            const b = pos.get(l.to);
            if (!a || !b) return null;
            const st = run?.links.find((x) => x.from === l.from && x.to === l.to);
            const flow = !!st && st.passed > 0;
            return (
              <path
                key={`${l.from}-${l.to}-${flow ? runKey : "x"}`}
                d={linkPath(a, b)}
                className={`auto-link${l.filter?.groups.some((g) => g.length) ? " auto-link--filtered" : ""}${flow ? " auto-link--flow" : ""}`}
                style={flow ? { animationDelay: `${((a.x - 90) / 190) * 0.15}s` } : undefined}
              />
            );
          })}
        </svg>
        {scenario.links.map((l) => {
          const a = pos.get(l.from);
          const b = pos.get(l.to);
          if (!a || !b) return null;
          const filtered = !!l.filter?.groups.some((g) => g.length);
          const st = run?.links.find((x) => x.from === l.from && x.to === l.to);
          const blocked = filtered && !!st && st.in > 0 && st.passed === 0;
          return (
            <button
              key={`f${l.from}-${l.to}`}
              type="button"
              data-coach={`filter-${l.from}-${l.to}`}
              className={`auto-filter${filtered ? " auto-filter--on" : ""}${blocked ? " auto-filter--blocked" : ""}`}
              style={{ left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 }}
              title={filtered ? `Filtr: ${l.filter?.label || "bez nazwy"}` : "Ustaw filtr"}
              aria-label={filtered ? `Filtr między modułem ${l.from} a ${l.to}: ${l.filter?.label || "bez nazwy"}` : `Ustaw filtr między modułem ${l.from} a ${l.to}`}
              onClick={() => onLink(l)}
            >
              {filtered ? "⧩" : "⚲"}
              {filtered && l.filter?.label ? <span className="auto-filter__label">{l.filter.label}</span> : null}
              {filtered && st ? (
                <span className="auto-filter__count" title={`Przeszło ${st.passed} z ${st.in} pakietów`}>
                  {st.passed}/{st.in}
                </span>
              ) : null}
            </button>
          );
        })}
        {scenario.modules.map((m: Module) => {
          const p = pos.get(m.id);
          if (!p) return null;
          const b = ops.get(m.id);
          const isRouter = m.type === "flow.router";
          return (
            <div key={m.id} className={`auto-node${selected === m.id ? " auto-node--on" : ""}`} style={{ left: p.x, top: p.y }}>
              {b && (
                <button
                  key={`b${runKey}`}
                  type="button"
                  data-coach={`bubble-${m.id}`}
                  style={{ animationDelay: `${((p.x - 90) / 190) * 0.15}s` }}
                  className={`auto-bubble${b.errors ? " auto-bubble--error" : ""}`}
                  onClick={() => onBubble(m.id)}
                  title="Pokaż wejście i wyjście"
                  aria-label={`Moduł ${m.id}: ${b.ops} operacji${b.errors ? `, błędy: ${b.errors}` : ""}`}
                >
                  {b.ops}
                  {b.errors ? " ⚠" : ""}
                </button>
              )}
              <button type="button" data-coach={`module-${m.id}`} className={`auto-node__circle${isRouter ? " auto-node__circle--router" : ""}`} onClick={() => onOpen(m.id)} aria-label={`Moduł ${m.id}: ${moduleTitle(m)}`}>
                <ModuleIcon module={m} size={isRouter ? 44 : 64} />
              </button>
              <span className="auto-node__n">{m.id}</span>
              <span className="auto-node__title">{moduleTitle(m)}</span>
              {(!hasNext.has(m.id) || isRouter) && (
                <button
                  type="button"
                  data-coach={`add-${m.id}`}
                  className="auto-node__add"
                  onClick={() => onAddAfter(m.id)}
                  title={isRouter ? "Dodaj trasę" : "Dodaj kolejny moduł"}
                  aria-label={isRouter ? `Dodaj trasę routera ${m.id}` : `Dodaj moduł po module ${m.id}`}
                >
                  +
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
