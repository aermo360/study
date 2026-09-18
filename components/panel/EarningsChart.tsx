import type { CSSProperties } from "react";
import { formatPln } from "./ui";

export type MonthPoint = { month: string; label: string; done: number; planned: number; hours: number };

const HATCH =
  "repeating-linear-gradient(45deg, var(--accent) 0 2px, color-mix(in srgb, var(--accent) 22%, transparent) 2px 6px)";

const tysFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });
/** Grosze → etykieta osi w złotych: "750", "1,5 tys.". */
export function axisLabel(grosze: number): string {
  const zl = grosze / 100;
  return zl >= 1000 ? `${tysFmt.format(zl / 1000)} tys.` : tysFmt.format(zl);
}

/** Maksimum osi = 4 × „okrągły” krok, żeby wszystkie linie siatki były okrągłymi kwotami. */
export function niceMax(value: number): number {
  if (value <= 0) return 100_000; // 1000 zł w groszach
  const raw = value / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= raw)! * pow;
  return step * 4;
}

/**
 * Słupki miesięczne: zarobione (pełne) + w planie (kreskowane), jedna oś.
 * Kolory uczelni celowo pominięte (WSB i PWr to zbliżone czerwienie) — podział w tabeli.
 */
export function EarningsChart({ points }: { points: MonthPoint[] }) {
  const max = niceMax(Math.max(...points.map((p) => p.done + p.planned)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  return (
    <figure>
      <figcaption className="mb-4 flex flex-wrap items-center gap-4 text-xs text-ink-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-3 rounded-sm" style={{ background: "var(--accent)" }} /> zarobione
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-3 rounded-sm" style={{ background: HATCH }} /> w planie
        </span>
      </figcaption>
      <div className="relative pl-12 sm:pl-14">
        {/* siatka i oś Y */}
        <div aria-hidden className="absolute inset-y-0 right-0 left-12 h-48 sm:left-14">
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: `${(t / max) * 100}%` }}
            >
              <span className="num absolute -top-2 -left-12 w-10 text-right text-[0.65rem] text-muted sm:-left-14 sm:w-12">
                {axisLabel(t)}
              </span>
            </div>
          ))}
        </div>
        <div className="relative flex h-48 items-end gap-1 sm:gap-2">
          {points.map((p) => {
            const doneH = (p.done / max) * 100;
            const planH = (p.planned / max) * 100;
            return (
              <div
                key={p.month}
                tabIndex={0}
                className="group relative flex h-full flex-1 flex-col justify-end outline-none"
                aria-label={`${p.label}: zarobione ${formatPln(p.done)}, w planie ${formatPln(p.planned)}`}
              >
                {p.planned > 0 && (
                  <div
                    className="w-full rounded-t-[4px]"
                    style={{ height: `${planH}%`, background: HATCH, marginBottom: p.done > 0 ? 2 : 0 }}
                  />
                )}
                {p.done > 0 && (
                  <div
                    className={`w-full ${p.planned > 0 ? "" : "rounded-t-[4px]"}`}
                    style={{ height: `${doneH}%`, background: "var(--accent)" }}
                  />
                )}
                {/* strefa hover większa niż słupek */}
                <div className="absolute inset-0 rounded-md group-hover:bg-ink/5 group-focus-visible:bg-ink/5" />
                <div
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-lg border border-line bg-paper-2 px-3 py-2 text-xs shadow-lg group-hover:block group-focus-visible:block"
                  style={{ "--tw-shadow": "var(--shadow)" } as CSSProperties}
                >
                  <div className="mb-1 font-semibold">{p.label}</div>
                  <div className="num">Zarobione: {formatPln(p.done)}</div>
                  <div className="num text-muted">W planie: {formatPln(p.planned)}</div>
                  <div className="num text-muted">{p.hours} h dydaktycznych</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex gap-1 sm:gap-2">
          {points.map((p) => (
            <div key={p.month} className="flex-1 text-center text-[0.65rem] text-muted uppercase">
              <span className="sm:hidden">{p.label[0]}</span>
              <span className="hidden sm:inline">{p.label.slice(0, 3)}</span>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
