/**
 * Lista scenariuszy GTM i presety na zajęcia. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/gtm/scenarios (index.ts), który pilnuje, że wzorce nie trafią do przeglądarki.
 */
import type { Lang } from "../i18n";
import type { GtmScenario, GtmScenarioSummary } from "../scenario-types";
import { gaFix, gaShop, gaSocial, utmLinks } from "./lumi";
import { metaBrief, metaFix, threePlatforms } from "./szprycha";

/** Scenariusz w języku ucznia: treść briefu, kroków i oceny; liczby, identyfikatory i strony sklepów bez zmian. */
type Builder = (lang?: Lang) => GtmScenario;

const BUILDERS: Builder[] = [metaBrief, metaFix, threePlatforms, utmLinks, gaSocial, gaShop, gaFix];
const ENTRIES = BUILDERS.map((b) => ({ id: b().id, b }));

/** Świeża kopia scenariusza (wywołujący może ją zmieniać). */
export function gtmScenario(id: string, lang: Lang = "pl"): GtmScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b(lang);
}

export function allGtm(lang: Lang = "pl"): GtmScenario[] {
  return BUILDERS.map((b) => b(lang));
}

const summary = (s: GtmScenario): GtmScenarioSummary => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, course: s.course, minutes: s.minutes, maxPoints: s.maxPoints, site: s.site });

export const GTM_SCENARIO_LIST: GtmScenarioSummary[] = allGtm().filter((s) => s.ready).map(summary);

/** Lista zadań w języku ucznia. */
export function gtmScenarioList(lang: Lang): GtmScenarioSummary[] {
  return lang === "pl" ? GTM_SCENARIO_LIST : allGtm(lang).filter((s) => s.ready).map(summary);
}

export const GTM_PRESETS: { id: string; label: string; scenarios: string[] }[] = [
  { id: "sma-piksele", label: "Social media Ads: piksele i konwersje (Meta, naprawa, trzy platformy)", scenarios: ["gtm-meta-szprycha", "gtm-meta-fix-szprycha", "gtm-three-szprycha"] },
  { id: "asm-start", label: "Analityka social media: UTM, GA4 od zera, zakup, naprawa", scenarios: ["gtm-utm-lumi", "gtm-ga4-lumi", "gtm-ga4-shop-lumi", "gtm-ga4-fix-lumi"] },
  // Praktyczny e-marketing (PWr), deck pem-ppc, blok 4: ćwiczenie 4 i naprawa kontenera dla szybszych.
  { id: "pwr-pomiar", label: "PWr PPC, blok 4: trzy platformy + naprawa kontenera", scenarios: ["gtm-three-szprycha", "gtm-meta-fix-szprycha"] },
];
