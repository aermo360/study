/**
 * Lista scenariuszy i wybór wariantu dla gracza. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/ads/scenarios (index.ts), który pilnuje, że to nie trafi do przeglądarki.
 */
import type { PlatformId } from "../model";
import type { Scenario } from "../scenario-types";
import { hydraulikBrief } from "./google-brief-hydraulik";
import { agdFix } from "./google-fix-agd";
import { hydraulikRounds } from "./google-rounds-hydraulik";
import { kawiarniaBrief } from "./meta-brief-kawiarnia";
import { szprychaBrief } from "./meta-brief-szprycha";
import { kwiaciarniaFix } from "./meta-fix-kwiaciarnia";
import { szprychaRounds } from "./meta-rounds-szprycha";
import { kropkaBrief } from "./tiktok-brief-kropka";
import { sznurowkaFix } from "./tiktok-fix-sznurowka";

type Def = { id: string; variants: number; build: (variant: number) => Scenario };

const DEFS: Def[] = [
  { id: "meta-brief-szprycha", variants: 3, build: szprychaBrief },
  { id: "meta-brief-kawiarnia", variants: 3, build: kawiarniaBrief },
  { id: "meta-fix-kwiaciarnia", variants: 1, build: () => kwiaciarniaFix() },
  { id: "meta-rounds-szprycha", variants: 1, build: () => szprychaRounds() },
  { id: "tiktok-brief-kropka", variants: 3, build: kropkaBrief },
  { id: "tiktok-fix-sznurowka", variants: 1, build: () => sznurowkaFix() },
  { id: "google-brief-hydraulik", variants: 3, build: hydraulikBrief },
  { id: "google-fix-agd", variants: 1, build: () => agdFix() },
  { id: "google-rounds-hydraulik", variants: 1, build: () => hydraulikRounds() },
];

export type ScenarioSummary = { id: string; title: string; lead: string; kind: Scenario["kind"]; platform: PlatformId; minutes: number; maxPoints: number };

export const SCENARIO_LIST: ScenarioSummary[] = DEFS.map((d) => d.build(0))
  .filter((s) => s.ready)
  .map((s) => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, platform: s.platform, minutes: s.minutes, maxPoints: s.maxPoints }));

/** Scenariusz w wariancie gracza (wariant z ziarna, więc ten sam gracz zawsze dostaje to samo). */
export function scenarioFor(id: string, playerSeed: number): Scenario | undefined {
  const def = DEFS.find((d) => d.id === id);
  return def ? def.build(playerSeed % def.variants) : undefined;
}

export function all(): Scenario[] {
  return DEFS.flatMap((d) => Array.from({ length: d.variants }, (_, v) => d.build(v)));
}

/** Zestawy scenariuszy na zajęcia. */
export const presets: { id: string; label: string; scenarios: string[] }[] = [
  { id: "zajecia-1", label: "Zajęcia 1: brief + napraw konto", scenarios: ["meta-brief-szprycha", "meta-fix-kwiaciarnia", "meta-brief-kawiarnia"] },
  { id: "zajecia-2", label: "Zajęcia 2: rundy optymalizacji + brief", scenarios: ["meta-rounds-szprycha", "meta-brief-kawiarnia"] },
  { id: "zajecia-2027-01-10", label: "Zajęcia 10.01.2027: TikTok (brief + napraw konto)", scenarios: ["tiktok-brief-kropka", "tiktok-fix-sznurowka"] },
  { id: "zajecia-2027-01-10-google", label: "Zajęcia 10.01.2027: Google Ads (brief + napraw konto)", scenarios: ["google-brief-hydraulik", "google-fix-agd"] },
  { id: "google-rundy", label: "Google Ads: rundy optymalizacji (raport wyszukiwanych haseł)", scenarios: ["google-rounds-hydraulik", "google-brief-hydraulik"] },
];
