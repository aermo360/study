/**
 * Strażnik zgodności wstecznej modyfikatorów rynku: bez `market` (i z pustym `{}`) symulator, oceny i widok wyników
 * dają dokładnie to samo co przed ich dodaniem (wersja 0.41.0, commit 50919b4).
 *
 * Wzorzec to skróty SHA-256 z JSON-a wyników każdego gotowego scenariusza (wszystkie warianty, kilka ziaren).
 * Odświeżenie wzorca (tylko po świadomej zmianie modelu symulacji): `UPDATE_MARKET_BASELINE=1 npx vitest run lib/ads/market-baseline.test.ts`.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gradeFor, policyFor, roundsFor, simulateFor } from "./engine";
import type { Campaign } from "./model";
import { BRIEF_DAYS, resultsView } from "./results";
import type { Scenario } from "./scenario-types";
import { all } from "./scenarios/registry";

const FIXTURE = path.join(__dirname, "__fixtures__", "market-baseline.json");
const SEEDS = [1, 7, 42];

const digest = (x: unknown) => createHash("sha256").update(JSON.stringify(x)).digest("hex");

/** Wszystkie przebiegi do porównania: klucz → wynik. `market` = undefined (stara ścieżka) albo neutralny rynek. */
export function baselineRuns(market?: Record<string, never>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const scenarios = all().filter((s) => s.ready);
  const variant = new Map<string, number>();
  for (const s of scenarios) {
    const v = variant.get(s.id) ?? 0;
    variant.set(s.id, v + 1);
    const key = `${s.id}#${v}`;
    const campaigns: [string, Campaign][] = [
      ["start", s.start],
      ["reference", s.reference],
    ];
    for (const seed of SEEDS) {
      for (const [name, c] of campaigns) {
        out[`${key}|sim|${name}|${seed}`] = market ? simulateFor(s, c, seed, BRIEF_DAYS, [], market) : simulateFor(s, c, seed, BRIEF_DAYS);
      }
      if (s.rounds) {
        for (const [name, d] of [
          ["passive", []],
          ["ideal", s.rounds.ideal],
        ] as const) {
          for (const day of [s.rounds.firstDay, s.rounds.lastDay]) {
            out[`${key}|rounds|${name}|${day}|${seed}`] = market ? roundsFor(s, s.start, [...d], day, seed, market) : roundsFor(s, s.start, [...d], day, seed);
          }
        }
      }
      out[`${key}|view|${seed}`] = view(s, seed, market);
    }
    for (const [name, c] of campaigns) {
      out[`${key}|grade|${name}`] = market ? gradeFor(s, c, 1, market) : gradeFor(s, c, 1);
      out[`${key}|policy|${name}`] = market ? policyFor(s, c, market) : policyFor(s, c);
    }
  }
  return out;
}

function view(s: Scenario, seed: number, market?: Record<string, never>) {
  const opts = { seed, grade: null, decisions: s.rounds?.ideal, day: s.rounds?.lastDay };
  return resultsView(s, s.reference, market ? { ...opts, market } : opts);
}

const hashes = (runs: Record<string, unknown>) => Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, digest(v)]));

describe("modyfikatory rynku: zgodność wsteczna", () => {
  it("bez rynku wyniki wszystkich gotowych scenariuszy są identyczne jak we wzorcu (zmiana wzorca tylko świadomie, z przeglądem różnic)", () => {
    const now = hashes(baselineRuns());
    if (process.env.UPDATE_MARKET_BASELINE === "1" || !existsSync(FIXTURE)) {
      if (process.env.UPDATE_MARKET_BASELINE !== "1") throw new Error(`Brak wzorca ${FIXTURE}`);
      writeFileSync(FIXTURE, `${JSON.stringify(now, null, 2)}\n`);
    }
    const saved = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(Object.keys(now).length).toBeGreaterThan(100);
    // Wzorzec obejmuje wszystkie gotowe scenariusze z ostatniego odświeżenia (0.93.0); nowsze nie mają z czym się porównać.
    expect(Object.fromEntries(Object.keys(saved).map((k) => [k, now[k]]))).toEqual(saved);
  });

  it("neutralny rynek ({}) daje to samo co brak rynku", () => {
    const saved = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    const neutral = hashes(baselineRuns({}));
    expect(Object.fromEntries(Object.keys(saved).map((k) => [k, neutral[k]]))).toEqual(saved);
    expect(neutral).toEqual(hashes(baselineRuns()));
  });
});
