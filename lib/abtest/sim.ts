/**
 * Symulacja danych „Wyścigu wariantów”: deterministyczny szum z ziarna (sesja, gracz, runda),
 * więc serwer może odtworzyć dane gracza w każdej chwili, a każdy gracz widzi trochę inny przebieg testu.
 */
import type { ChartData, ChartTruth, Counts, FatigueWeek, RaceData, RaceRound, RaceTruth } from "./model";

/** Ziarno z kilku liczb i napisu (FNV-1a). */
export function seedOf(...parts: Array<string | number>): number {
  let h = 0x811c9dc5;
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Generator mulberry32: liczby z [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-12);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Losowanie z rozkładu dwumianowego: dokładnie dla małych prób, przybliżenie normalne dla dużych. */
export function binomial(r: () => number, n: number, p: number): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  const variance = n * p * (1 - p);
  if (variance >= 12) return Math.max(0, Math.min(n, Math.round(n * p + Math.sqrt(variance) * gauss(r))));
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
}

/** Dni tygodnia: weekend w social media ma więcej ruchu (wspólny mnożnik dla obu wariantów). */
const WEEK = [1, 0.96, 0.98, 1, 1.05, 1.14, 1.1];

/** Dane testu do dnia `upTo` (prefiks jest zawsze ten sam dla tego samego ziarna). */
export function raceData(round: RaceRound, truth: RaceTruth, seed: number, upTo: number): RaceData {
  const r = rng(seed);
  const days: RaceData["days"] = [];
  const visits = round.top === "visits";
  for (let d = 0; d < Math.min(upTo, round.maxDays); d++) {
    const dayFactor = WEEK[d % 7] * (1 + 0.05 * gauss(r));
    const day: Record<string, Record<string, Counts>> = {};
    for (const v of round.variants) day[v.id] = {};
    for (const s of round.segments) {
      // Ruch segmentu dzielony losowo między warianty (dwumianowo), jak przy prawdziwym przydziale: przy planie 50/50 podział nie daje fałszywego alarmu SRM.
      let left = Math.max(0, Math.round(round.daily * round.variants.length * dayFactor * s.share * (1 + 0.02 * gauss(r))));
      let shareLeft = 1;
      const tops = round.variants.map((v, i) => {
        const p = truth.split[v.id] ?? 1 / round.variants.length;
        const n = i === round.variants.length - 1 ? left : binomial(r, left, Math.min(1, p / shareLeft));
        left -= n;
        shareLeft -= p;
        return n;
      });
      round.variants.forEach((v, i) => {
        const rates = truth.rates[v.id][s.id];
        const top = tops[i];
        const clicks = visits ? top : binomial(r, top, rates.ctr);
        const buys = binomial(r, clicks, rates.cvr);
        let revenue = 0;
        for (let i = 0; i < buys; i++) revenue += rates.aov * Math.exp(0.35 * gauss(r) - 0.06);
        day[v.id][s.id] = { top, clicks, buys, revenue: Math.round(revenue) };
      });
    }
    days.push(day);
  }
  return { kind: "race", days };
}

/** Krzywe utrzymania (rolka) albo tygodnie zmęczenia kreacji z lekkim szumem gracza. */
export function chartData(base: ChartBase, seed: number): ChartData {
  const r = rng(seed);
  if (base.kind === "retention") {
    return {
      kind: "chart",
      chart: "retention",
      series: base.series.map((s) => {
        let prev = 100;
        const curve = s.curve.map((x, i) => {
          if (i === 0) return 100;
          const y = Math.min(prev, Math.max(1, Math.round(x + 0.6 * gauss(r))));
          prev = y;
          return y;
        });
        return { variant: s.variant, curve, views: Math.round(s.views * (1 + 0.03 * gauss(r))), ctr: Math.round(s.ctr * (1 + 0.05 * gauss(r)) * 100) / 100 };
      }),
    };
  }
  return {
    kind: "chart",
    chart: "fatigue",
    target: base.target,
    weeks: base.weeks.map((w): FatigueWeek => ({
      week: w.week,
      frequency: Math.round(w.frequency * (1 + 0.03 * gauss(r)) * 10) / 10,
      ctr: Math.round(w.ctr * (1 + 0.03 * gauss(r)) * 100) / 100,
      cpa: Math.round(w.cpa * (1 + 0.02 * gauss(r))),
      spend: w.spend,
    })),
  };
}

export type ChartBase =
  | { kind: "retention"; series: Array<{ variant: string; curve: number[]; views: number; ctr: number }> }
  | { kind: "fatigue"; target: number; weeks: FatigueWeek[] };

export type { ChartTruth };
