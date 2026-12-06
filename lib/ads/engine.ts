/**
 * Spina scenariusz, platformę, ukryte cechy kreacji, weryfikację, symulację i ocenę.
 * Tylko serwer (korzysta z ukrytych cech kreacji i wzorcowych rozwiązań).
 */
import "server-only";
import type { Lang } from "./i18n";
import { hiddenOf } from "./creatives/hidden";
import { libraryAspect } from "./creatives/library";
import { marketFor, type MarketInput } from "./market";
import { gradeCampaign, gradeFix, withPublishPenalty, type GradeCtx } from "./grade";
import type { Aspect, Campaign, Decision, Grade, Issue, MediaRef } from "./model";
import { platformOf } from "./platforms";
import { rejectedAds, reviewAd, type PolicyFinding } from "./policy";
import { gradeRounds, roundsComparison } from "./rounds";
import type { Scenario } from "./scenario-types";
import { simulateSearch } from "./search";
import { simulate, type SimResult } from "./simulate";
import { progressFor, stepsFor, type AdsStep, type StepProgress } from "./steps";

export function aspectOfMedia(m: MediaRef): Aspect {
  return m.kind === "upload" ? m.aspect : (libraryAspect(m.id) ?? "1:1");
}

export function ctxFor(s: Scenario, market?: MarketInput, lang?: Lang): GradeCtx {
  const ctx: GradeCtx = { platform: platformOf(s.platform), scenario: s, traits: hiddenOf, aspectOf: aspectOfMedia, lang };
  if (strictFor(s, market)) ctx.strictPolicy = true;
  return ctx;
}

/** Czy na platformie scenariusza trwa zaostrzona weryfikacja (zdarzenie rynkowe). */
const strictFor = (s: Scenario, market?: MarketInput) => marketFor(market, s.platform).strictPolicy;

export function validateFor(s: Scenario, c: Campaign, lang?: Lang): Issue[] {
  return platformOf(s.platform).validate(c, s.today, (id) => libraryAspect(id), lang);
}

/** Uwagi z weryfikacji dla każdej reklamy (id reklamy → uwagi). */
export function policyFor(s: Scenario, c: Campaign, market?: MarketInput, lang?: Lang): Record<string, PolicyFinding[]> {
  const out: Record<string, PolicyFinding[]> = {};
  const opts = { strict: strictFor(s, market), lang };
  for (const set of c.adSets) for (const ad of set.ads) out[ad.id] = reviewAd(ad, c, s, opts);
  return out;
}

/**
 * Symulacja kampanii. `market` = zdarzenia rynkowe aktywne przy publikacji (market.ts, market-events.ts);
 * bez niego wynik jest identyczny jak przed dodaniem rynku.
 */
export function simulateFor(s: Scenario, c: Campaign, seed: number, days: number, decisions: Decision[] = [], market?: MarketInput): SimResult {
  const rejected = rejectedAds(c, s, { strict: strictFor(s, market) });
  if (s.search) return simulateSearch({ scenario: { brief: s.brief, truth: s.truth, search: s.search }, campaign: c, decisions, days, seed, rejected, market });
  return simulate({
    platform: platformOf(s.platform),
    scenario: s,
    campaign: c,
    decisions,
    days,
    seed,
    traits: hiddenOf,
    aspectOf: aspectOfMedia,
    rejected,
    market,
  });
}

/**
 * Ocena kampanii po publikacji (brief / napraw konto) z karą za kolejne publikacje.
 * Ocena zależy tylko od ustawień kampanii; z rynku liczy się wyłącznie zaostrzona weryfikacja (`strictPolicy`).
 */
export function gradeFor(s: Scenario, c: Campaign, publishes: number, market?: MarketInput, lang?: Lang): Grade {
  const ctx = ctxFor(s, market, lang);
  const g = s.kind === "fix" ? gradeFix(c, ctx) : gradeCampaign(c, ctx);
  return withPublishPenalty(g, publishes, s.maxPoints);
}

/** Rundy: wyniki ucznia do dnia `day` oraz ocena względem biernego i wzorcowego prowadzenia. */
export function roundsFor(
  s: Scenario,
  c: Campaign,
  decisions: Decision[],
  day: number,
  seed: number,
  market?: MarketInput,
): { result: SimResult; grade: Grade; passiveProfit: number; oracleProfit: number } {
  if (!s.rounds) throw new Error("To nie jest scenariusz z rundami");
  // Punkty odniesienia (bierne i wzorcowe prowadzenie) liczymy na tym samym rynku co ucznia, więc ocena zostaje uczciwa.
  const base = { platform: platformOf(s.platform), scenario: s, seed, traits: hiddenOf, aspectOf: aspectOfMedia, rejected: rejectedAds(c, s, { strict: strictFor(s, market) }), market };
  const run = s.search ? (campaign: Campaign, d: Decision[], days: number) => simulateFor(s, campaign, seed, days, d, market) : undefined;
  const cmp = roundsComparison(base, c, decisions, s.rounds.ideal, day, run);
  return { result: cmp.student, grade: gradeRounds(s, cmp, decisions, c), passiveProfit: cmp.passive.profit, oracleProfit: cmp.oracle.profit };
}

/**
 * Kroki „krok po kroku” dla scenariusza: bez pozycji, których ocena tego scenariusza w ogóle nie zna (np. dayparting,
 * gdy klient nie ma godzin szczytu). Krok, który przez to stracił wszystkie sprawdzenia, znika: nie dotyczy zadania.
 */
export function stepsOf(s: Scenario): AdsStep[] {
  const steps = stepsFor(s);
  if (s.kind === "rounds") return steps;
  const known = new Set(gradeFor(s, s.reference, 1).items.map((i) => i.id));
  return steps.flatMap((step) => {
    if (!step.checks.length) return [step];
    const checks = step.checks.filter((c) => c === "seed:*" || known.has(c));
    return checks.length ? [{ ...step, checks }] : [];
  });
}

/** Stan kroków dla szkicu: ta sama ocena co po publikacji (bez kary za publikacje). */
export function progressOf(s: Scenario, c: Campaign): StepProgress[] {
  return progressFor(stepsOf(s), gradeFor(s, c, 1));
}
