/**
 * Lista scenariuszy i wybór wariantu dla gracza. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/ads/scenarios (index.ts), który pilnuje, że to nie trafi do przeglądarki.
 */
import type { PlatformId } from "../model";
import type { Scenario } from "../scenario-types";
import { kawiarniaBrief } from "./meta-brief-kawiarnia";
import { szprychaBrief } from "./meta-brief-szprycha";
import { kwiaciarniaFix } from "./meta-fix-kwiaciarnia";
import { szprychaRounds } from "./meta-rounds-szprycha";

type Def = { id: string; variants: number; build: (variant: number) => Scenario };

const DEFS: Def[] = [
  { id: "meta-brief-szprycha", variants: 3, build: szprychaBrief },
  { id: "meta-brief-kawiarnia", variants: 3, build: kawiarniaBrief },
  { id: "meta-fix-kwiaciarnia", variants: 1, build: () => kwiaciarniaFix() },
  { id: "meta-rounds-szprycha", variants: 1, build: () => szprychaRounds() },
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
];
