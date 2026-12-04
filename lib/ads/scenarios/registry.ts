import type { Lang } from "../i18n";
/**
 * Lista scenariuszy i wybór wariantu dla gracza. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/ads/scenarios (index.ts), który pilnuje, że to nie trafi do przeglądarki.
 */
import type { PlatformId } from "../model";
import type { Scenario } from "../scenario-types";
import { zamknieciGoogle, zamknieciMeta, zamknieciTikTok } from "./boss-zamknieci";
import { kartonBrief } from "./google-brief-karton";
import { hydraulikBrief } from "./google-brief-hydraulik";
import { agdFix } from "./google-fix-agd";
import { hydraulikRounds } from "./google-rounds-hydraulik";
import { kawiarniaBrief } from "./meta-brief-kawiarnia";
import { pazurekBrief } from "./meta-brief-pazurek";
import { klawiszBrief } from "./reddit-brief-klawisz";
import { koscBrief } from "./reddit-brief-kosc";
import { filamentowniaFix } from "./reddit-fix-filamentownia";
import { szprychaBrief } from "./meta-brief-szprycha";
import { kwiaciarniaFix } from "./meta-fix-kwiaciarnia";
import { szprychaRounds } from "./meta-rounds-szprycha";
import { knotBrief } from "./tiktok-brief-knot";
import { kropkaBrief } from "./tiktok-brief-kropka";
import { skarpetkowoFix } from "./tiktok-fix-skarpetkowo";
import { sznurowkaFix } from "./tiktok-fix-sznurowka";

/** `build(variant, lang)`: treść briefu w języku gracza (lib/ads/i18n; brak = polski). Liczby i prawda rynku od języka nie zależą. */
type Def = { id: string; variants: number; build: (variant: number, lang?: Lang) => Scenario };

const DEFS: Def[] = [
  { id: "meta-brief-szprycha", variants: 3, build: szprychaBrief },
  { id: "meta-brief-kawiarnia", variants: 3, build: kawiarniaBrief },
  { id: "meta-fix-kwiaciarnia", variants: 1, build: (_v, lang) => kwiaciarniaFix(lang) },
  { id: "meta-rounds-szprycha", variants: 1, build: (_v, lang) => szprychaRounds(lang) },
  { id: "tiktok-brief-kropka", variants: 3, build: kropkaBrief },
  { id: "tiktok-fix-sznurowka", variants: 1, build: (_v, lang) => sznurowkaFix(lang) },
  { id: "google-brief-hydraulik", variants: 3, build: hydraulikBrief },
  { id: "google-fix-agd", variants: 1, build: (_v, lang) => agdFix(lang) },
  { id: "google-rounds-hydraulik", variants: 1, build: (_v, lang) => hydraulikRounds(lang) },
  { id: "reddit-brief-klawisz", variants: 3, build: klawiszBrief },
  { id: "reddit-fix-filamentownia", variants: 1, build: (_v, lang) => filamentowniaFix(lang) },
  // Gra „Wojna agencji”: krótkie zlecenia (ok. 10 min) i finał z budżetem dzielonym na trzy kanały (boss.ts).
  { id: "meta-brief-pazurek", variants: 3, build: pazurekBrief },
  { id: "tiktok-brief-knot", variants: 3, build: knotBrief },
  { id: "google-brief-karton", variants: 3, build: kartonBrief },
  { id: "reddit-brief-kosc", variants: 3, build: koscBrief },
  { id: "tiktok-fix-skarpetkowo", variants: 1, build: (_v, lang) => skarpetkowoFix(lang) },
  { id: "boss-zamknieci-meta", variants: 1, build: (_v, lang) => zamknieciMeta(undefined, lang) },
  { id: "boss-zamknieci-tiktok", variants: 1, build: (_v, lang) => zamknieciTikTok(undefined, lang) },
  { id: "boss-zamknieci-google", variants: 1, build: (_v, lang) => zamknieciGoogle(undefined, lang) },
];

export type ScenarioSummary = { id: string; title: string; lead: string; kind: Scenario["kind"]; platform: PlatformId; minutes: number; maxPoints: number };

export const SCENARIO_LIST: ScenarioSummary[] = DEFS.map((d) => d.build(0))
  .filter((s) => s.ready)
  .map((s) => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, platform: s.platform, minutes: s.minutes, maxPoints: s.maxPoints }));

/** Scenariusz w wariancie gracza (wariant z ziarna, więc ten sam gracz zawsze dostaje to samo). */
export function scenarioFor(id: string, playerSeed: number, lang?: Lang): Scenario | undefined {
  const def = DEFS.find((d) => d.id === id);
  return def ? def.build(playerSeed % def.variants, lang) : undefined;
}

export function all(lang?: Lang): Scenario[] {
  return DEFS.flatMap((d) => Array.from({ length: d.variants }, (_, v) => d.build(v, lang)));
}

/** Zestawy scenariuszy na zajęcia. */
export const presets: { id: string; label: string; scenarios: string[] }[] = [
  { id: "zajecia-1", label: "Zajęcia 1: brief + napraw konto", scenarios: ["meta-brief-szprycha", "meta-fix-kwiaciarnia", "meta-brief-kawiarnia"] },
  { id: "zajecia-2", label: "Zajęcia 2: rundy optymalizacji + brief", scenarios: ["meta-rounds-szprycha", "meta-brief-kawiarnia"] },
  { id: "zajecia-2027-01-10", label: "Zajęcia 10.01.2027: TikTok (brief + napraw konto)", scenarios: ["tiktok-brief-kropka", "tiktok-fix-sznurowka"] },
  { id: "zajecia-2027-01-10-google", label: "Zajęcia 10.01.2027: Google Ads (brief + napraw konto)", scenarios: ["google-brief-hydraulik", "google-fix-agd"] },
  { id: "google-rundy", label: "Google Ads: rundy optymalizacji (raport wyszukiwanych haseł)", scenarios: ["google-rounds-hydraulik", "google-brief-hydraulik"] },
  { id: "reddit", label: "Reddit Ads: brief + napraw konto (społeczności, ton, komentarze)", scenarios: ["reddit-brief-klawisz", "reddit-fix-filamentownia"] },
  // Praktyczny e-marketing (PWr), deck pem-ppc: cały dzień, krótkie briefy z „Wojny agencji” jako zadania dla szybszych i w bloku social.
  {
    id: "pwr-ppc",
    label: "PWr PPC: Google Ads (brief, rundy, napraw konto) + Meta/TikTok",
    scenarios: ["google-brief-hydraulik", "google-brief-karton", "google-rounds-hydraulik", "google-fix-agd", "meta-brief-pazurek", "tiktok-brief-knot", "meta-fix-kwiaciarnia"],
  },
];
