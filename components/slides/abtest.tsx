/**
 * Wykresy do decku o testach A/B (asm-cw-3), app/slides-abtest.css. Dane z tego samego silnika co gra „Wyścig wariantów”
 * (lib/abtest), więc liczby na slajdach zgadzają się z grą. Kolory tylko z tokenów --uni-*: wariant A = --uni-fg,
 * wariant B = --uni-brand; każda seria ma etykietę przy końcu, więc tożsamość nie zależy od koloru.
 */
import type { ReactNode } from "react";
import type { RaceRound, RaceTruth } from "@/lib/abtest/model";
import { CHART_BASE, roundById, TRUTH } from "@/lib/abtest/rounds";
import { raceData } from "@/lib/abtest/sim";
import { chanceBetter, cumulative, wilson } from "@/lib/abtest/stats";

const W = 1000;
const pl = (x: number, d = 1) => x.toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });

function Frame({ h, label, children }: { h: number; label: string; children: ReactNode }) {
  return (
    <svg className="abf" viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label}>
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ przedziały: mała i duża próba */

function Intervals() {
  const rows = [
    { group: "Po 2 dniach (ok. 15 tys. wyświetleń na wariant)", a: [5, 15000], b: [8, 15000] },
    { group: "Po 14 dniach (ok. 105 tys. wyświetleń na wariant)", a: [35, 105000], b: [58, 105000] },
  ] as const;
  const max = 1.2;
  const x = (v: number) => 340 + (v / max) * 600;
  let y = 30;
  return (
    <Frame h={330} label="Przedziały 95% zakupów na 1000 wyświetleń: przy małej próbie nachodzą na siebie, przy dużej już nie">
      {[0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map((t) => (
        <g key={t}>
          <line className="abf-grid" x1={x(t)} x2={x(t)} y1={20} y2={300} />
          <text className="abf-axis" x={x(t)} y={322} textAnchor="middle">
            {pl(t)}
          </text>
        </g>
      ))}
      {rows.map((r) => {
        const out = (
          <g key={r.group}>
            <text className="abf-group" x={20} y={y + 6}>
              {r.group}
            </text>
            {(["a", "b"] as const).map((k, i) => {
              const [buys, n] = r[k];
              const [lo, hi] = wilson(buys, n);
              const yy = y + 34 + i * 40;
              return (
                <g key={k}>
                  <text className={`abf-label abf-label--${k}`} x={20} y={yy + 6}>
                    {k.toUpperCase()}: {buys} zakupów · {pl((buys / n) * 1000, 2)} na 1000
                  </text>
                  <line className={`abf-ci abf-ci--${k}`} x1={x(lo * 1000)} x2={x(hi * 1000)} y1={yy} y2={yy} />
                  <circle className={`abf-dot abf-dot--${k}`} cx={x((buys / n) * 1000)} cy={yy} r={9} />
                </g>
              );
            })}
          </g>
        );
        y += 140;
        return out;
      })}
    </Frame>
  );
}

/* ------------------------------------------------------------------ podglądanie w teście A/A */

/** Pierwszy przebieg testu A/A (stałe ziarno), w którym „szansa” przekracza 90% w pierwszych dniach, a na końcu wraca do remisu. */
export function peekingSeries(): number[] {
  const round = roundById("aa") as RaceRound;
  const truth = TRUTH.aa as RaceTruth;
  for (let seed = 1; seed < 2000; seed++) {
    const d = raceData(round, truth, seed, round.maxDays);
    const p = Array.from({ length: round.maxDays }, (_, k) => chanceBetter(cumulative(d, "A", k + 1, null), cumulative(d, "A2", k + 1, null), "perMille") ?? 0.5);
    if (p.slice(1, 5).some((x) => x > 0.92) && p[13] > 0.3 && p[13] < 0.7) return p.map((x) => x * 100);
  }
  return [];
}

function Peeking() {
  const p = peekingSeries();
  const x = (d: number) => 90 + ((d - 1) / 13) * 780;
  const y = (v: number) => 20 + (1 - v / 100) * 300;
  const peak = p.reduce((b, v, i) => (v > p[b] ? i : b), 0);
  return (
    <Frame h={360} label="Test A/A: szansa, że kopia jest lepsza, skacze ponad 90%, a po dwóch tygodniach wraca do remisu">
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line className="abf-grid" x1={90} x2={870} y1={y(t)} y2={y(t)} />
          <text className="abf-axis" x={78} y={y(t) + 6} textAnchor="end">
            {t}%
          </text>
        </g>
      ))}
      <line className="abf-ref" x1={90} x2={870} y1={y(95)} y2={y(95)} />
      <text className="abf-ref-text" x={880} y={y(95) + 6}>
        95%
      </text>
      <line className="abf-ref" x1={90} x2={870} y1={y(50)} y2={y(50)} />
      <text className="abf-ref-text" x={880} y={y(50) + 6}>
        remis
      </text>
      <path className="abf-line abf-line--b" d={p.map((v, i) => `${i ? "L" : "M"}${x(i + 1)},${y(v)}`).join("")} />
      {p.map((v, i) => (
        <circle key={i} className="abf-dot abf-dot--b" cx={x(i + 1)} cy={y(v)} r={i === peak ? 10 : 5} />
      ))}
      <text className="abf-callout" x={x(peak + 1) + 18} y={y(p[peak]) + 34}>
        dzień {peak + 1}: {Math.round(p[peak])}% „wygranej”
      </text>
      <text className="abf-callout" x={x(14)} y={y(p[13]) + 40} textAnchor="end">
        dzień 14: {Math.round(p[13])}%
      </text>
      {Array.from({ length: 14 }, (_, i) => (
        <text key={i} className="abf-axis" x={x(i + 1)} y={348} textAnchor="middle">
          {i + 1}
        </text>
      ))}
    </Frame>
  );
}

/* ------------------------------------------------------------------ efekt zależny od segmentu (interakcja) */

function Segments() {
  const t = TRUTH.segmenty as RaceTruth;
  const pm = (v: string, s: string) => t.rates[v][s].ctr * t.rates[v][s].cvr * 1000;
  const groups = [
    { label: "Rolki", a: pm("A", "reels"), b: pm("B", "reels") },
    { label: "Aktualności", a: pm("A", "feed"), b: pm("B", "feed") },
    { label: "Razem", a: (pm("A", "reels") + pm("A", "feed")) / 2, b: (pm("B", "reels") + pm("B", "feed")) / 2 },
  ];
  const y = (v: number) => 330 - (v / 1) * 290;
  return (
    <Frame h={390} label="Efekt zależny od segmentu: film wygrywa w rolkach, zdjęcie w aktualnościach, a razem jest remis">
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line className="abf-grid" x1={80} x2={960} y1={y(v)} y2={y(v)} />
          <text className="abf-axis" x={68} y={y(v) + 6} textAnchor="end">
            {pl(v, 2)}
          </text>
        </g>
      ))}
      {groups.map((g, gi) => {
        const gx = 140 + gi * 290;
        return (
          <g key={g.label}>
            {(["a", "b"] as const).map((k, i) => {
              const v = g[k];
              const bx = gx + i * 104;
              return (
                <g key={k}>
                  <path className={`abf-bar abf-bar--${k}`} d={`M${bx},${y(0)}V${y(v) + 6}Q${bx},${y(v)} ${bx + 6},${y(v)}H${bx + 94}Q${bx + 100},${y(v)} ${bx + 100},${y(v) + 6}V${y(0)}Z`} />
                  <text className="abf-value" x={bx + 50} y={y(v) - 10} textAnchor="middle">
                    {k.toUpperCase()} {pl(v, 2)}
                  </text>
                </g>
              );
            })}
            <text className="abf-group" x={gx + 102} y={372} textAnchor="middle">
              {g.label}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}

/* ------------------------------------------------------------------ lejek: CTR a koszt zakupu */

function Funnel() {
  const t = TRUTH["klik-czy-zakup"] as RaceTruth;
  const A = t.rates.A.all;
  const B = t.rates.B.all;
  const cpm = 24;
  const rows = [
    { label: "CTR", a: A.ctr * 100, b: B.ctr * 100, f: (v: number) => `${pl(v)}%`, better: "a" },
    { label: "Konwersja z kliknięcia", a: A.cvr * 100, b: B.cvr * 100, f: (v: number) => `${pl(v)}%`, better: "b" },
    { label: "Zakupy na 1000 wyświetleń", a: A.ctr * A.cvr * 1000, b: B.ctr * B.cvr * 1000, f: (v: number) => pl(v, 2), better: "b" },
    { label: "Koszt zakupu (CPA)", a: cpm / (A.ctr * A.cvr * 1000), b: cpm / (B.ctr * B.cvr * 1000), f: (v: number) => `${Math.round(v)} zł`, better: "b" },
  ];
  return (
    <Frame h={400} label="Promocja wygrywa CTR-em, rzemiosło wygrywa konwersją, zakupami na 1000 wyświetleń i kosztem zakupu">
      {rows.map((r, i) => {
        const y0 = 20 + i * 96;
        const max = Math.max(r.a, r.b);
        return (
          <g key={r.label}>
            <text className="abf-group" x={20} y={y0 + 34}>
              {r.label}
            </text>
            {(["a", "b"] as const).map((k, j) => {
              const v = r[k];
              const w = (v / max) * 470;
              return (
                <g key={k}>
                  <rect className={`abf-bar abf-bar--${k}`} x={380} y={y0 + j * 36 + 4} width={w} height={28} rx={4} />
                  <text className="abf-value" x={380 + w + 12} y={y0 + j * 36 + 25}>
                    {k === "a" ? "A promocja" : "B rzemiosło"}: {r.f(v)}
                    {r.better === k ? "  ✓" : ""}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </Frame>
  );
}

/* ------------------------------------------------------------------ krzywa utrzymania */

function Retention() {
  const base = CHART_BASE.haczyk;
  if (base.kind !== "retention") return null;
  const x = (s: number) => 90 + (s / 15) * 780;
  const y = (v: number) => 20 + (1 - v / 100) * 300;
  return (
    <Frame h={370} label="Krzywa utrzymania: haczyk B zatrzymuje po 3 sekundach ok. 72% widzów, A ok. 33%; B traci widzów w 9. sekundzie">
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <line className="abf-grid" x1={90} x2={870} y1={y(t)} y2={y(t)} />
          <text className="abf-axis" x={78} y={y(t) + 6} textAnchor="end">
            {t}%
          </text>
        </g>
      ))}
      <line className="abf-ref" x1={x(3)} x2={x(3)} y1={20} y2={320} />
      <text className="abf-ref-text" x={x(3) + 8} y={36}>
        3 s
      </text>
      {base.series.map((s) => {
        const k = s.variant === "A" ? "a" : "b";
        return (
          <g key={s.variant}>
            <path className={`abf-line abf-line--${k}`} d={s.curve.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("")} />
            <circle className={`abf-dot abf-dot--${k}`} cx={x(3)} cy={y(s.curve[3])} r={8} />
            <text className="abf-value" x={x(3) + 14} y={y(s.curve[3]) + (k === "a" ? 26 : -12)}>
              {s.variant}: {s.curve[3]}%
            </text>
            <text className={`abf-label abf-label--${k}`} x={880} y={y(s.curve[15]) + 6}>
              {s.variant === "A" ? "A · produkt" : "B · sytuacja"}
            </text>
          </g>
        );
      })}
      <text className="abf-callout" x={x(9) + 10} y={y(41) + 34}>
        9 s: pojawia się cena
      </text>
      {Array.from({ length: 16 }, (_, i) => (
        <text key={i} className="abf-axis" x={x(i)} y={350} textAnchor="middle">
          {i}
        </text>
      ))}
    </Frame>
  );
}

/* ------------------------------------------------------------------ zmęczenie kreacji */

function Fatigue() {
  const base = CHART_BASE.zmeczenie;
  if (base.kind !== "fatigue") return null;
  const x = (w: number) => 150 + ((w - 1) / 7) * 700;
  const y = (v: number) => 20 + (1 - v / 80) * 290;
  return (
    <Frame h={380} label="Zmęczenie kreacji: wraz ze wzrostem częstotliwości koszt zakupu rośnie i w 5. tygodniu przekracza cel 45 zł">
      {[0, 20, 40, 60, 80].map((t) => (
        <g key={t}>
          <line className="abf-grid" x1={90} x2={870} y1={y(t)} y2={y(t)} />
          <text className="abf-axis" x={78} y={y(t) + 6} textAnchor="end">
            {t} zł
          </text>
        </g>
      ))}
      <line className="abf-ref" x1={90} x2={870} y1={y(base.target)} y2={y(base.target)} />
      <text className="abf-ref-text" x={880} y={y(base.target) + 6}>
        cel {base.target} zł
      </text>
      <path className="abf-line abf-line--b" d={base.weeks.map((w, i) => `${i ? "L" : "M"}${x(w.week)},${y(w.cpa)}`).join("")} />
      {base.weeks.map((w) => (
        <g key={w.week}>
          <circle className={`abf-dot ${w.cpa > base.target ? "abf-dot--bad" : "abf-dot--b"}`} cx={x(w.week)} cy={y(w.cpa)} r={7} />
          <text className="abf-value abf-value--small" x={x(w.week)} y={y(w.cpa) - 14} textAnchor="middle">
            {w.cpa} zł
          </text>
          <text className="abf-axis" x={x(w.week)} y={346} textAnchor="middle">
            tydz. {w.week}
          </text>
          <text className="abf-axis abf-axis--strong" x={x(w.week)} y={370} textAnchor="middle">
            {pl(w.frequency)}×
          </text>
        </g>
      ))}
      <text className="abf-axis" x={20} y={370}>
        częst.
      </text>
    </Frame>
  );
}

const KINDS = { intervals: Intervals, peeking: Peeking, segments: Segments, funnel: Funnel, retention: Retention, fatigue: Fatigue } as const;

/** Wykres do slajdu: kind = intervals | peeking | segments | funnel | retention | fatigue. */
export function AbFigure({ kind, caption }: { kind: keyof typeof KINDS; caption?: string }) {
  const C = KINDS[kind];
  return (
    <figure className="abf-wrap">
      {C ? <C /> : null}
      {caption && <figcaption className="abf-caption">{caption}</figcaption>}
    </figure>
  );
}

export const abtestComponents = { AbFigure };
