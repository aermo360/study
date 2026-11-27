/**
 * Lista scenariuszy GTM i presety na zajęcia. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/gtm/scenarios (index.ts), który pilnuje, że wzorce nie trafią do przeglądarki.
 */
import type { GtmScenario, GtmScenarioSummary } from "../scenario-types";
import { gaFix, gaShop, gaSocial, utmLinks } from "./lumi";
import { metaBrief, metaFix, threePlatforms } from "./szprycha";

const BUILDERS: (() => GtmScenario)[] = [metaBrief, metaFix, threePlatforms, utmLinks, gaSocial, gaShop, gaFix];

const CACHE = new Map<string, GtmScenario>();
for (const b of BUILDERS) {
  const s = b();
  CACHE.set(s.id, s);
}

const ENTRIES = BUILDERS.map((b) => ({ id: b().id, b }));

/** Świeża kopia scenariusza (wywołujący może ją zmieniać). */
export function gtmScenario(id: string): GtmScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b();
}

export function allGtm(): GtmScenario[] {
  return BUILDERS.map((b) => b());
}

export const GTM_SCENARIO_LIST: GtmScenarioSummary[] = [...CACHE.values()]
  .filter((s) => s.ready)
  .map((s) => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, course: s.course, minutes: s.minutes, maxPoints: s.maxPoints, site: s.site }));

export const GTM_PRESETS: { id: string; label: string; scenarios: string[] }[] = [
  { id: "sma-piksele", label: "Social media Ads: piksele i konwersje (Meta, naprawa, trzy platformy)", scenarios: ["gtm-meta-szprycha", "gtm-meta-fix-szprycha", "gtm-three-szprycha"] },
  { id: "asm-start", label: "Analityka social media: UTM, GA4 od zera, zakup, naprawa", scenarios: ["gtm-utm-lumi", "gtm-ga4-lumi", "gtm-ga4-shop-lumi", "gtm-ga4-fix-lumi"] },
];
