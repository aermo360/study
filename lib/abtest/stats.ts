/**
 * Statystyka testów A/B bez zależności (wspólna dla przeglądarki i serwera):
 * metryki z liczników, przedział Wilsona (95%), szansa, że wariant jest lepszy (przybliżenie rozkładu Beta),
 * test podziału ruchu (SRM, chi-kwadrat z 1 stopniem swobody).
 */
import type { Counts, MetricId, RaceData } from "./model";

export const ZERO: Counts = { top: 0, clicks: 0, buys: 0, revenue: 0 };

export function add(a: Counts, b: Counts): Counts {
  return { top: a.top + b.top, clicks: a.clicks + b.clicks, buys: a.buys + b.buys, revenue: a.revenue + b.revenue };
}

/** Suma liczników wariantu do dnia `upTo` włącznie (1 = pierwszy dzień), w segmencie albo razem (segment = null). */
export function cumulative(data: RaceData, variant: string, upTo: number, segment: string | null): Counts {
  let c = ZERO;
  for (const day of data.days.slice(0, upTo)) {
    const v = day[variant] ?? {};
    for (const [seg, counts] of Object.entries(v)) if (segment === null || seg === segment) c = add(c, counts);
  }
  return c;
}

/** Licznik i mianownik metryki będącej odsetkiem (do przedziału i szansy na wygraną). */
function fraction(c: Counts, m: MetricId, visits: boolean): { x: number; n: number; scale: number } | null {
  if (m === "ctr") return { x: c.clicks, n: c.top, scale: 100 };
  if (m === "cvr") return visits ? { x: c.buys, n: c.top, scale: 100 } : { x: c.buys, n: c.clicks, scale: 100 };
  if (m === "perMille" || m === "cpa") return { x: c.buys, n: c.top, scale: 1000 };
  return null;
}

export function metric(c: Counts, m: MetricId, cpm: number, visits = false): number | null {
  const spend = (c.top * cpm) / 1000;
  switch (m) {
    case "ctr":
      return c.top ? (c.clicks / c.top) * 100 : null;
    case "cvr":
      return visits ? (c.top ? (c.buys / c.top) * 100 : null) : c.clicks ? (c.buys / c.clicks) * 100 : null;
    case "perMille":
      return c.top ? (c.buys / c.top) * 1000 : null;
    case "cpa":
      return c.buys ? spend / c.buys : null;
    case "aov":
      return c.buys ? c.revenue / c.buys : null;
    case "revMille":
      return c.top ? (c.revenue / c.top) * 1000 : null;
  }
}

/** Przedział Wilsona 95% dla odsetka x/n. */
export function wilson(x: number, n: number, z = 1.96): [number, number] {
  if (n <= 0) return [0, 1];
  const p = x / n;
  const d = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/** Przedział 95% metryki (null, gdy metryka nie jest odsetkiem, np. średni koszyk). */
export function interval(c: Counts, m: MetricId, cpm: number, visits = false): [number, number] | null {
  const f = fraction(c, m, visits);
  if (!f || f.n === 0) return null;
  const [lo, hi] = wilson(f.x, f.n);
  if (m === "cpa") {
    const spendPerTop = cpm / 1000;
    return [hi > 0 ? spendPerTop / hi : Infinity, lo > 0 ? spendPerTop / lo : Infinity];
  }
  return [lo * f.scale, hi * f.scale];
}

/** Dystrybuanta rozkładu normalnego (przybliżenie Abramowitza i Steguna 26.2.17). */
export function normCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/**
 * Szansa, że wariant `b` ma wyższy odsetek niż `a` (rozkłady Beta(x+1, n−x+1) przybliżone normalnym).
 * Dla CPA „lepszy” znaczy niższy koszt, czyli wyższy odsetek zakupów na wyświetlenie: liczymy tak samo.
 * null, gdy metryka nie jest odsetkiem.
 */
export function chanceBetter(a: Counts, b: Counts, m: MetricId, visits = false): number | null {
  const fa = fraction(a, m, visits);
  const fb = fraction(b, m, visits);
  if (!fa || !fb || fa.n === 0 || fb.n === 0) return null;
  const beta = (x: number, n: number) => {
    const al = x + 1;
    const be = n - x + 1;
    return { mean: al / (al + be), v: (al * be) / ((al + be) ** 2 * (al + be + 1)) };
  };
  const A = beta(fa.x, fa.n);
  const B = beta(fb.x, fb.n);
  return normCdf((B.mean - A.mean) / Math.sqrt(A.v + B.v));
}

/** Test podziału ruchu (SRM): p-wartość chi-kwadrat dla oczekiwanego 50/50. */
export function srmPValue(a: number, b: number): number {
  const n = a + b;
  if (n === 0) return 1;
  const e = n / 2;
  const chi = ((a - e) ** 2 + (b - e) ** 2) / e;
  // chi-kwadrat z 1 st. swobody: P(X > chi) = 2 * (1 − Φ(√chi)).
  return 2 * (1 - normCdf(Math.sqrt(chi)));
}

export function fmt(x: number | null, digits = 1): string {
  if (x === null || !Number.isFinite(x)) return "–";
  return x.toLocaleString("pl-PL", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
