"use client";

/**
 * Wykresy „Wyścigu wariantów” w czystym SVG: linie z pasmem przedziału 95%, linie odniesienia,
 * celownik z dymkiem po najechaniu i etykiety przy końcach linii (tożsamość wariantu nie tylko kolorem).
 * Kolory serii z tokenów --ab-series-* (app/gra/abtest.css). Jedna oś Y na wykres.
 */
import { useId, useRef, useState, type ReactNode } from "react";

export type Pt = { x: number; y: number | null; lo?: number | null; hi?: number | null };
export type Series = { id: string; label: string; slot: number; points: Pt[]; dashed?: boolean };
export type RefLine = { y: number; label: string };

const W = 720;
const PAD = { l: 52, r: 96, t: 14, b: 30 };

/** Krok podziałki „okrągły” (1, 2, 2,5, 5 × 10^k), tak by wyszło ok. `n` przedziałów. */
function niceStep(span: number, n: number): number {
  const raw = span / Math.max(1, n);
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

function ticks(min: number, max: number, n = 4): number[] {
  const step = niceStep(max - min, n);
  const out: number[] = [];
  for (let v = min; v <= max + step * 1e-6; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/** Górna granica osi zaokrąglona do pełnego kroku podziałki. */
function niceTop(min: number, v: number, n = 4): number {
  if (v <= min) return min + 1;
  const step = niceStep(v - min, n);
  return min + Math.ceil((v - min) / step - 1e-9) * step;
}

export function LineChart({
  series,
  xMin,
  xMax,
  yMin = 0,
  yMax,
  height = 260,
  xLabel,
  yFmt,
  xFmt = (x) => String(x),
  refs = [],
  bands = true,
  onPick,
  picked,
  title,
}: {
  series: Series[];
  xMin: number;
  xMax: number;
  yMin?: number;
  yMax?: number;
  height?: number;
  xLabel: string;
  yFmt: (y: number) => string;
  xFmt?: (x: number) => string;
  refs?: RefLine[];
  bands?: boolean;
  /** Klik w wykres wybiera wartość X (np. sekundę albo tydzień). */
  onPick?: (x: number) => void;
  picked?: number | null;
  title: string;
}) {
  const clip = useId();
  const box = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const all = series.flatMap((s) => s.points.flatMap((p) => [p.y, bands ? p.hi : null])).filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
  const top = yMax ?? niceTop(yMin, Math.max(...all, ...refs.map((r) => r.y), 0) * 1.05);
  const sx = (x: number) => PAD.l + ((x - xMin) / Math.max(1, xMax - xMin)) * (W - PAD.l - PAD.r);
  const sy = (y: number) => PAD.t + (1 - (Math.min(Math.max(y, yMin), top) - yMin) / Math.max(1e-9, top - yMin)) * (H - PAD.t - PAD.b);
  const xs = Array.from(new Set(series.flatMap((s) => s.points.map((p) => p.x)))).sort((a, b) => a - b);
  const xTicks = xMax - xMin <= 16 ? Array.from({ length: xMax - xMin + 1 }, (_, i) => xMin + i) : ticks(xMin, xMax, 7).map(Math.round);

  const locate = (clientX: number): number | null => {
    const el = box.current;
    if (!el || !xs.length) return null;
    const r = el.getBoundingClientRect();
    const vx = ((clientX - r.left) / r.width) * W;
    let best = xs[0];
    for (const x of xs) if (Math.abs(sx(x) - vx) < Math.abs(sx(best) - vx)) best = x;
    return best;
  };

  const path = (pts: Pt[]) =>
    pts
      .filter((p) => p.y !== null && Number.isFinite(p.y))
      .map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y as number).toFixed(1)}`)
      .join("");
  const band = (pts: Pt[]) => {
    const ok = pts.filter((p) => p.lo !== null && p.lo !== undefined && p.hi !== null && p.hi !== undefined && Number.isFinite(p.lo) && Number.isFinite(p.hi));
    if (ok.length < 2) return "";
    const up = ok.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.hi as number).toFixed(1)}`).join("");
    const down = [...ok].reverse().map((p) => `L${sx(p.x).toFixed(1)},${sy(p.lo as number).toFixed(1)}`).join("");
    return `${up}${down}Z`;
  };

  // Etykiety przy końcach linii, rozsunięte, gdy wypadają za blisko siebie.
  const ends = series
    .map((s) => {
      const last = [...s.points].reverse().find((p) => p.y !== null && Number.isFinite(p.y));
      return last ? { s, x: sx(last.x), y: sy(last.y as number) } : null;
    })
    .filter((e): e is { s: Series; x: number; y: number } => e !== null)
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;

  const hx = hover ?? null;
  const tip: ReactNode =
    hx === null ? null : (
      <div className="ab-tip" style={{ left: `${(sx(hx) / W) * 100}%` }} role="status">
        <strong>{xFmt(hx)}</strong>
        {series.map((s) => {
          const p = s.points.find((q) => q.x === hx);
          if (!p || p.y === null) return null;
          return (
            <span key={s.id} className="ab-tip__row">
              <i className={`ab-key ab-key--${s.slot}`} aria-hidden />
              {s.label}: <b>{yFmt(p.y)}</b>
              {bands && p.lo !== null && p.lo !== undefined && p.hi !== null && p.hi !== undefined && Number.isFinite(p.hi) && (
                <em>
                  {" "}
                  ({yFmt(p.lo)}–{yFmt(p.hi)})
                </em>
              )}
            </span>
          );
        })}
      </div>
    );

  return (
    <figure className="ab-chart">
      <figcaption className="ab-chart__title">{title}</figcaption>
      <div className="ab-chart__box">
        <svg
          ref={box}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title}
          onPointerMove={(e) => setHover(locate(e.clientX))}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            const x = locate(e.clientX);
            if (onPick && x !== null) onPick(x);
          }}
          style={{ cursor: onPick ? "pointer" : "crosshair" }}
        >
          <defs>
            <clipPath id={clip}>
              <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
            </clipPath>
          </defs>
          {ticks(yMin, top).map((t) => (
            <g key={t}>
              <line className="ab-grid" x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} />
              <text className="ab-axis-text" x={PAD.l - 8} y={sy(t) + 4} textAnchor="end">
                {yFmt(t)}
              </text>
            </g>
          ))}
          <line className="ab-baseline" x1={PAD.l} x2={W - PAD.r} y1={sy(yMin)} y2={sy(yMin)} />
          {xTicks.map((t) => (
            <text key={t} className="ab-axis-text" x={sx(t)} y={H - 10} textAnchor="middle">
              {xFmt(t)}
            </text>
          ))}
          <text className="ab-axis-text" x={W - PAD.r + 28} y={H - 10}>
            {xLabel}
          </text>
          {refs.map((r) => (
            <g key={r.label}>
              <line className="ab-ref" x1={PAD.l} x2={W - PAD.r} y1={sy(r.y)} y2={sy(r.y)} />
              <text className="ab-ref-text" x={W - PAD.r + 6} y={sy(r.y) + 4}>
                {r.label}
              </text>
            </g>
          ))}
          {picked !== null && picked !== undefined && <line className="ab-picked" x1={sx(picked)} x2={sx(picked)} y1={PAD.t} y2={H - PAD.b} />}
          <g clipPath={`url(#${clip})`}>
            {bands && series.map((s) => <path key={`b${s.id}`} className={`ab-band ab-band--${s.slot}`} d={band(s.points)} />)}
            {series.map((s) => (
              <path key={`l${s.id}`} className={`ab-line ab-line--${s.slot}`} d={path(s.points)} strokeDasharray={s.dashed ? "6 5" : undefined} />
            ))}
          </g>
          {series.map((s) => {
            const last = [...s.points].reverse().find((p) => p.y !== null && Number.isFinite(p.y));
            return last ? <circle key={`d${s.id}`} className={`ab-dot ab-dot--${s.slot}`} cx={sx(last.x)} cy={sy(last.y as number)} r={4} /> : null;
          })}
          {series.length > 1 &&
            ends.map((e) => (
            <text key={`t${e.s.id}`} className="ab-end-label" x={W - PAD.r + 8} y={e.y + 4}>
              {e.s.label}
            </text>
          ))}
          {hx !== null && (
            <>
              <line className="ab-cross" x1={sx(hx)} x2={sx(hx)} y1={PAD.t} y2={H - PAD.b} />
              {series.map((s) => {
                const p = s.points.find((q) => q.x === hx);
                return p && p.y !== null ? <circle key={`h${s.id}`} className={`ab-dot ab-dot--${s.slot}`} cx={sx(hx)} cy={sy(p.y)} r={5} /> : null;
              })}
            </>
          )}
        </svg>
        {tip}
      </div>
      {series.length > 1 && (
        <div className="ab-legend">
          {series.map((s) => (
            <span key={s.id}>
              <i className={`ab-key ab-key--${s.slot}`} aria-hidden /> {s.label}
            </span>
          ))}
          {bands && <span className="ab-legend__note">pasmo = przedział 95%</span>}
        </div>
      )}
    </figure>
  );
}

/** Słupki pionowe (jedna seria) z dymkiem; `mark` wyróżnia słupki z etykietą. */
export function BarChart({
  bars,
  height = 150,
  yFmt,
  title,
  onPick,
  picked,
  refY,
}: {
  bars: Array<{ x: number; label: string; value: number }>;
  height?: number;
  yFmt: (y: number) => string;
  title: string;
  onPick?: (x: number) => void;
  picked?: number | null;
  refY?: RefLine;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const top = niceTop(0, Math.max(...bars.map((b) => b.value), refY?.y ?? 0, 0.0001) * 1.05, 3);
  const inner = W - PAD.l - PAD.r;
  const step = inner / Math.max(1, bars.length);
  const bw = Math.min(56, step - 6);
  const sy = (y: number) => PAD.t + (1 - y / top) * (H - PAD.t - PAD.b);
  const hb = bars.find((b) => b.x === hover);
  return (
    <figure className="ab-chart">
      <figcaption className="ab-chart__title">{title}</figcaption>
      <div className="ab-chart__box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} onPointerLeave={() => setHover(null)}>
          {ticks(0, top, 3).map((t) => (
            <g key={t}>
              <line className="ab-grid" x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} />
              <text className="ab-axis-text" x={PAD.l - 8} y={sy(t) + 4} textAnchor="end">
                {yFmt(t)}
              </text>
            </g>
          ))}
          {refY && (
            <g>
              <line className="ab-ref" x1={PAD.l} x2={W - PAD.r} y1={sy(refY.y)} y2={sy(refY.y)} />
              <text className="ab-ref-text" x={W - PAD.r + 6} y={sy(refY.y) + 4}>
                {refY.label}
              </text>
            </g>
          )}
          {bars.map((b, i) => {
            const x = PAD.l + i * step + (step - bw) / 2;
            const y = sy(b.value);
            const h = Math.max(0, sy(0) - y);
            const r = Math.min(4, h);
            return (
              <g key={b.x} onPointerEnter={() => setHover(b.x)} onClick={() => onPick?.(b.x)} style={{ cursor: onPick ? "pointer" : "default" }}>
                <rect x={PAD.l + i * step} y={PAD.t} width={step} height={H - PAD.t - PAD.b} fill="transparent" />
                <path className={`ab-bar${picked === b.x ? " ab-bar--picked" : ""}`} d={`M${x},${sy(0)}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${sy(0)}Z`} />
                <text className="ab-axis-text" x={x + bw / 2} y={H - 10} textAnchor="middle">
                  {b.label}
                </text>
              </g>
            );
          })}
          <line className="ab-baseline" x1={PAD.l} x2={W - PAD.r} y1={sy(0)} y2={sy(0)} />
        </svg>
        {hb && (
          <div className="ab-tip" style={{ left: `${((PAD.l + bars.indexOf(hb) * step + step / 2) / W) * 100}%` }} role="status">
            <strong>{hb.label}</strong>
            <span className="ab-tip__row">
              <b>{yFmt(hb.value)}</b>
            </span>
          </div>
        )}
      </div>
    </figure>
  );
}

/** Wskaźnik „szansa, że wariant jest lepszy”: pasek 0–100% z progiem 95% i statusem słownym (nie tylko kolor). */
export function ChanceGauge({ value, better, worse, segment }: { value: number | null; better: string; worse: string; segment?: string }) {
  const pct = value === null ? null : Math.round(value * 1000) / 10;
  const lead = pct === null ? null : pct >= 50 ? { who: better, p: pct } : { who: worse, p: Math.round((100 - pct) * 10) / 10 };
  const state = lead === null ? "none" : lead.p >= 95 ? "sure" : lead.p >= 80 ? "lean" : "open";
  const label = state === "sure" ? "✓ Wynik pewny (≥ 95%)" : state === "lean" ? "◐ Przewaga, ale jeszcze niepewna" : state === "open" ? "○ Za wcześnie, by coś orzec" : "Brak danych";
  return (
    <div className={`ab-gauge ab-gauge--${state}`}>
      <div className="ab-gauge__head">
        <span>
          Szansa, że <b>{better}</b> jest lepsze od <b>{worse}</b>
          {segment ? ` · ${segment}` : ""}
        </span>
        <strong className="ab-gauge__num">{pct === null ? "–" : `${pct.toLocaleString("pl-PL")}%`}</strong>
      </div>
      <div className="ab-gauge__track" aria-hidden>
        <span className="ab-gauge__fill" style={{ width: `${pct ?? 0}%` }} />
        <span className="ab-gauge__mark" style={{ left: "5%" }} />
        <span className="ab-gauge__mark" style={{ left: "95%" }} />
      </div>
      <div className="ab-gauge__scale" aria-hidden>
        <span>{worse} lepsze</span>
        <span>remis 50%</span>
        <span>{better} lepsze</span>
      </div>
      <p className="ab-gauge__state">{label}</p>
    </div>
  );
}
