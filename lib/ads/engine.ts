/**
 * Spina scenariusz, platformę, ukryte cechy kreacji, weryfikację, symulację i ocenę.
 * Tylko serwer (korzysta z ukrytych cech kreacji i wzorcowych rozwiązań).
 */
import "server-only";
import { hiddenOf } from "./creatives/hidden";
import { libraryAspect } from "./creatives/library";
import { gradeCampaign, gradeFix, withPublishPenalty, type GradeCtx } from "./grade";
import type { Aspect, Campaign, Decision, Grade, Issue, MediaRef } from "./model";
import { platformOf } from "./platforms";
import { rejectedAds, reviewAd, type PolicyFinding } from "./policy";
import { gradeRounds, roundsComparison } from "./rounds";
import type { Scenario } from "./scenario-types";
import { simulateSearch } from "./search";
import { simulate, type SimResult } from "./simulate";

export function aspectOfMedia(m: MediaRef): Aspect {
  return m.kind === "upload" ? m.aspect : (libraryAspect(m.id) ?? "1:1");
}

export function ctxFor(s: Scenario): GradeCtx {
  return { platform: platformOf(s.platform), scenario: s, traits: hiddenOf, aspectOf: aspectOfMedia };
}

export function validateFor(s: Scenario, c: Campaign): Issue[] {
  return platformOf(s.platform).validate(c, s.today, (id) => libraryAspect(id));
}

/** Uwagi z weryfikacji dla każdej reklamy (id reklamy → uwagi). */
export function policyFor(s: Scenario, c: Campaign): Record<string, PolicyFinding[]> {
  const out: Record<string, PolicyFinding[]> = {};
  for (const set of c.adSets) for (const ad of set.ads) out[ad.id] = reviewAd(ad, c, s);
  return out;
}

export function simulateFor(s: Scenario, c: Campaign, seed: number, days: number, decisions: Decision[] = []): SimResult {
  if (s.search) return simulateSearch({ scenario: { brief: s.brief, truth: s.truth, search: s.search }, campaign: c, decisions, days, seed, rejected: rejectedAds(c, s) });
  return simulate({
    platform: platformOf(s.platform),
    scenario: s,
    campaign: c,
    decisions,
    days,
    seed,
    traits: hiddenOf,
    aspectOf: aspectOfMedia,
    rejected: rejectedAds(c, s),
  });
}

/** Ocena kampanii po publikacji (brief / napraw konto) z karą za kolejne publikacje. */
export function gradeFor(s: Scenario, c: Campaign, publishes: number): Grade {
  const ctx = ctxFor(s);
  const g = s.kind === "fix" ? gradeFix(c, ctx) : gradeCampaign(c, ctx);
  return withPublishPenalty(g, publishes, s.maxPoints);
}

/** Rundy: wyniki ucznia do dnia `day` oraz ocena względem biernego i wzorcowego prowadzenia. */
export function roundsFor(s: Scenario, c: Campaign, decisions: Decision[], day: number, seed: number): { result: SimResult; grade: Grade; passiveProfit: number; oracleProfit: number } {
  if (!s.rounds) throw new Error("To nie jest scenariusz z rundami");
  const base = { platform: platformOf(s.platform), scenario: s, seed, traits: hiddenOf, aspectOf: aspectOfMedia, rejected: rejectedAds(c, s) };
  const run = s.search ? (campaign: Campaign, d: Decision[], days: number) => simulateFor(s, campaign, seed, days, d) : undefined;
  const cmp = roundsComparison(base, c, decisions, s.rounds.ideal, day, run);
  return { result: cmp.student, grade: gradeRounds(s, cmp, decisions, c), passiveProfit: cmp.passive.profit, oracleProfit: cmp.oracle.profit };
}
