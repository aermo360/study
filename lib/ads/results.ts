/**
 * Widok wyników opublikowanej kampanii (tabela dzienna, statusy, polityki, a w rundach decyzje i punkty odniesienia).
 * Wspólny dla gry i piaskownicy prowadzącego; bez zapisu do bazy. Tylko serwer (scenariusz z ukrytą prawdą).
 */
import "server-only";
import { applyAll } from "./draft";
import { policyFor, roundsFor, simulateFor } from "./engine";
import type { MarketInput } from "./market";
import type { Lang } from "./i18n";
import type { Campaign, Decision, Grade } from "./model";
import type { PolicyFinding } from "./policy";
import type { Scenario } from "./scenario-types";
import type { SimResult } from "./simulate";

/** Ile dni symulujemy po publikacji w briefie i „napraw konto”. */
export const BRIEF_DAYS = 7;

export type ResultsView = {
  sim: SimResult;
  /** Ostatni pokazany dzień i (w rundach) ostatni dzień kampanii. */
  day: number;
  lastDay: number;
  /** Kampania po decyzjach do dziś (aktualne budżety i statusy). */
  current: Campaign;
  decisions: Decision[];
  policy: Record<string, PolicyFinding[]>;
  grade: Grade | null;
  final: boolean;
  /** Po zakończeniu rund: punkty odniesienia. */
  passiveProfit: number | null;
  oracleProfit: number | null;
  lessons: string[];
};

/** Dzień rund przycięty do zakresu scenariusza. */
export function clampRoundsDay(s: Scenario, raw: number): number {
  const r = s.rounds!;
  return Math.min(r.lastDay, Math.max(r.firstDay, raw));
}

/**
 * Wyniki kampanii. Brief i „napraw konto”: 7 dni, ocena z publikacji (`grade`).
 * Rundy: stan na dzień `day` po decyzjach; ocena dopiero w ostatnim dniu.
 */
export function resultsView(
  s: Scenario,
  published: Campaign,
  opts: { seed: number; grade: Grade | null; decisions?: Decision[]; day?: number; /** Zdarzenia rynkowe z chwili publikacji (market.ts). */ market?: MarketInput; /** Język uwag weryfikacji. */ lang?: Lang },
): ResultsView {
  const policy = policyFor(s, published, opts.market, opts.lang);
  if (s.kind !== "rounds" || !s.rounds) {
    return {
      sim: simulateFor(s, published, opts.seed, BRIEF_DAYS, [], opts.market),
      day: BRIEF_DAYS,
      lastDay: BRIEF_DAYS,
      current: published,
      decisions: [],
      policy,
      grade: opts.grade,
      final: true,
      passiveProfit: null,
      oracleProfit: null,
      lessons: [],
    };
  }
  const day = clampRoundsDay(s, opts.day ?? s.rounds.firstDay);
  const decisions = opts.decisions ?? [];
  const r = roundsFor(s, published, decisions, day, opts.seed, opts.market);
  const final = day >= s.rounds.lastDay;
  return {
    sim: r.result,
    day,
    lastDay: s.rounds.lastDay,
    current: applyAll(published, decisions, day + 1),
    decisions,
    policy,
    grade: final ? r.grade : null,
    final,
    passiveProfit: final ? r.passiveProfit : null,
    oracleProfit: final ? r.oracleProfit : null,
    lessons: final ? s.rounds.lessons : [],
  };
}
