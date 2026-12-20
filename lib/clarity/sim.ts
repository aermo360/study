/**
 * Symulacja „Detektywa z mapą cieplną” (czyste funkcje, deterministyczne z ziarna sesja/gracz/runda):
 * lekki szum w dowodach (każdy gracz widzi trochę inne liczby, ale ten sam obraz) i test A/B wybranej zmiany.
 * Generator i losowanie dwumianowe są wspólne z „Wyścigiem wariantów”.
 */
import { binomial, rng, seedOf } from "../abtest/sim";
import { normCdf } from "../abtest/stats";
import type { Device, Evidence, Round, TestResult } from "./model";

export { seedOf };

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-12);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const DEVICES: Device[] = ["phone", "desktop"];

/** Dowody rundy z szumem gracza: liczby ±kilka procent, kolejność i proporcje bez zmian. */
export function evidenceOf(round: Round, seed: number): Evidence {
  const r = rng(seed);
  const jit = (x: number, sd: number) => x * (1 + sd * gauss(r));
  const count = (x: number, sd = 0.05) => (x <= 0 ? 0 : Math.max(1, Math.round(jit(x, sd))));
  const pct = (x: number, sd = 0.06) => Math.max(0, Math.round(jit(x, sd) * 10) / 10);
  const e = round.evidence;

  const clicks = Object.fromEntries(
    DEVICES.map((d) => [
      d,
      e.clicks[d].map((h) => {
        const all = count(h.all);
        return { ...h, all, dead: Math.min(all, count(h.dead, 0.07)), rage: Math.min(all, count(h.rage, 0.08)) };
      }),
    ]),
  ) as Evidence["clicks"];

  const scroll = Object.fromEntries(
    DEVICES.map((d) => {
      const s = e.scroll[d];
      let prev = 100;
      const reach: Record<string, number> = {};
      for (const b of round.blocks) {
        const base = s.reach[b.id] ?? prev;
        const v = base >= 100 ? 100 : Math.max(1, Math.min(prev, Math.round(jit(base, 0.03))));
        reach[b.id] = v;
        prev = v;
      }
      return [d, { fold: s.fold, reach }];
    }),
  ) as Evidence["scroll"];

  const funnelSteps = e.funnel.steps.map((s) => ({ ...s }));
  for (const d of DEVICES) {
    let prev = Infinity;
    for (const s of funnelSteps) {
      const v = Math.min(prev, count(s[d], 0.04));
      s[d] = v;
      prev = v;
    }
  }

  return {
    ...e,
    sessions: { phone: count(e.sessions.phone, 0.03), desktop: count(e.sessions.desktop, 0.03) },
    clicks,
    scroll,
    signals: e.signals.map((s) => ({ ...s, phone: pct(s.phone), desktop: pct(s.desktop) })),
    funnel: { ...e.funnel, steps: funnelSteps },
    breakdown: e.breakdown ? { ...e.breakdown, rows: e.breakdown.rows.map((x) => ({ ...x, value: x.unit === "%" ? pct(x.value, 0.05) : count(x.value, 0.08) })) } : undefined,
  };
}

/** Szansa, że B ma wyższy odsetek niż A (przybliżenie normalne różnicy dwóch proporcji). */
export function chanceBetter(a: { sessions: number; conv: number }, b: { sessions: number; conv: number }): number {
  if (!a.sessions || !b.sessions) return 0.5;
  const pa = a.conv / a.sessions;
  const pb = b.conv / b.sessions;
  const se = Math.sqrt((pa * (1 - pa)) / a.sessions + (pb * (1 - pb)) / b.sessions);
  if (se === 0) return pb > pa ? 1 : pb < pa ? 0 : 0.5;
  return normCdf((pb - pa) / se);
}

export const WIN = 0.95;

/** Test A/B zmiany o prawdziwym efekcie `uplift` (np. 0,14 = +14%): sesje dzielone po równo, konwersje z rozkładu dwumianowego. */
export function simulateTest(round: Round, tested: string, uplift: number, skipped: boolean, seed: number): TestResult {
  const r = rng(seedOf("cl-test", seed, tested));
  const { baseline, sessions, days } = round.test;
  const nA = Math.round(sessions * (1 + 0.02 * gauss(r)));
  const nB = Math.round(sessions * (1 + 0.02 * gauss(r)));
  const a = { sessions: nA, conv: binomial(r, nA, baseline) };
  const b = { sessions: nB, conv: binomial(r, nB, Math.min(0.99, Math.max(0, baseline * (1 + uplift)))) };
  const pa = a.conv / Math.max(1, a.sessions);
  const pb = b.conv / Math.max(1, b.sessions);
  const chance = chanceBetter(a, b);
  return {
    metric: round.test.metric,
    days,
    skipped,
    tested,
    a,
    b,
    uplift: pa > 0 ? pb / pa - 1 : 0,
    chance,
    verdict: chance >= WIN ? "win" : chance <= 1 - WIN ? "lose" : "flat",
    trueUplift: uplift,
  };
}
