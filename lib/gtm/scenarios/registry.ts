/**
 * Lista scenariuszy GTM i presety na zajęcia. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/gtm/scenarios (index.ts), który pilnuje, że wzorce nie trafią do przeglądarki.
 */
import type { Lang } from "../i18n";
import type { GtmScenario, GtmScenarioSummary } from "../scenario-types";
import { gaFix, gaShop, gaSocial, utmLinks } from "./lumi";
import { clarityConsent, contactForm } from "./lumi-wordpress";
import { adsPurchaseStart, googleTagStart, metaBasicStart, metaBrief, metaFix, threePlatforms } from "./szprycha";

/** Scenariusz w języku ucznia: treść briefu, kroków i oceny; liczby, identyfikatory i strony sklepów bez zmian. */
type Builder = (lang?: Lang) => GtmScenario;

const BUILDERS: Builder[] = [metaBrief, metaFix, threePlatforms, googleTagStart, adsPurchaseStart, metaBasicStart, utmLinks, gaSocial, gaShop, gaFix, contactForm, clarityConsent];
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
  // Analityka marketingowa (deck analityka-marketingowa): blok 3 w symulatorze, potem przygotowanie do WordPressa i Clarity z bloku 4.
  {
    id: "am-dzien",
    label: "Analityka marketingowa: GA4 od zera, naprawa, formularz kontaktowy, Clarity po zgodzie",
    scenarios: ["gtm-ga4-lumi", "gtm-ga4-fix-lumi", "gtm-contact-lumi", "gtm-clarity-lumi", "gtm-utm-lumi", "gtm-ga4-shop-lumi"],
  },
  // Praktyczny e-marketing (PWr), deck pem-ppc, blok 5: trzy krótkie zadania po kolei, dla szybszych trzy platformy i naprawa kontenera.
  {
    id: "pwr-pomiar",
    label: "PWr PPC, blok 5: Szprycha od podstaw (tag Google, konwersja, piksel)",
    scenarios: ["gtm-google-tag-szprycha", "gtm-ads-purchase-szprycha", "gtm-meta-basic-szprycha", "gtm-three-szprycha", "gtm-meta-fix-szprycha"],
  },
];
