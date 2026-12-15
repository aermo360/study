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
import { kadrowoBrief } from "./linkedin-brief-kadrowo";
import { biuroLiczyFix } from "./linkedin-fix-biuroliczy";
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
  { id: "linkedin-brief-kadrowo", variants: 3, build: kadrowoBrief },
  { id: "linkedin-fix-biuroliczy", variants: 1, build: (_v, lang) => biuroLiczyFix(lang) },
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

const ALL_TASKS = SCENARIO_LIST.filter((s) => !s.id.startsWith("boss-"));

/** Miejsce zadania w planie dnia: numer bloku, etykieta karty i czy to zadanie „dla szybszych”. */
export type PresetBlock = { block: number; label?: string; extra?: boolean };

/** Zestawy scenariuszy na zajęcia. Opcjonalne `blocks` grupują listę studenta blokami dnia (jak w symulatorze treści). */
export const presets: { id: string; label: string; scenarios: string[]; blockNames?: Record<number, string>; blocks?: Record<string, PresetBlock> }[] = [
  { id: "zajecia-1", label: "Zajęcia 1: brief + napraw konto", scenarios: ["meta-brief-szprycha", "meta-fix-kwiaciarnia", "meta-brief-kawiarnia"] },
  { id: "zajecia-2", label: "Zajęcia 2: rundy optymalizacji + brief", scenarios: ["meta-rounds-szprycha", "meta-brief-kawiarnia"] },
  { id: "zajecia-2027-01-10", label: "Zajęcia 10.01.2027: TikTok (brief + napraw konto)", scenarios: ["tiktok-brief-kropka", "tiktok-fix-sznurowka"] },
  { id: "zajecia-2027-01-10-google", label: "Zajęcia 10.01.2027: Google Ads (brief + napraw konto)", scenarios: ["google-brief-hydraulik", "google-fix-agd"] },
  { id: "google-rundy", label: "Google Ads: rundy optymalizacji (raport wyszukiwanych haseł)", scenarios: ["google-rounds-hydraulik", "google-brief-hydraulik"] },
  { id: "reddit", label: "Reddit Ads: brief + napraw konto (społeczności, ton, komentarze)", scenarios: ["reddit-brief-klawisz", "reddit-fix-filamentownia"] },
  { id: "linkedin", label: "LinkedIn Ads: brief + napraw konto (kierowanie B2B, formularz, przełączniki)", scenarios: ["linkedin-brief-kadrowo", "linkedin-fix-biuroliczy"] },
  // Wszystkie zadania: jednej platformy albo całego symulatora (np. do pracy we własnym tempie, gry są bez limitu czasu).
  // Bez finałów „Wojny agencji” (boss-*): to zadania na budżet dzielony między trzy kanały, w tej grze zostają do zaznaczenia ręcznie.
  { id: "meta-wszystkie", label: "Meta: wszystkie zadania", scenarios: ALL_TASKS.filter((s) => s.platform === "meta").map((s) => s.id) },
  { id: "wszystkie", label: "Wszystkie zadania (wszystkie platformy)", scenarios: ALL_TASKS.map((s) => s.id) },
  // Praktyczny e-marketing (PWr), deck pem-ppc: jedno ćwiczenie na blok, krótkie briefy z „Wojny agencji” jako zadania dla szybszych.
  // Blok 1 (teoria) jest bez gry, blok 5 (pomiar) to osobna gra „Menedżer tagów”. Nazwy bloków jak na mapie dnia w decku (PPC_DAY_BLOCKS w components/slides/seo.tsx).
  {
    id: "pwr-ppc",
    label: "PWr PPC: cały dzień (bloki 2–4)",
    scenarios: [
      "google-brief-hydraulik",
      "google-rounds-hydraulik",
      "google-fix-agd",
      "google-brief-karton",
      "meta-brief-szprycha",
      "tiktok-brief-kropka",
      "reddit-brief-klawisz",
      "tiktok-brief-knot",
      "linkedin-brief-kadrowo",
      "linkedin-fix-biuroliczy",
    ],
    blockNames: { 2: "Blok 2 · Google Ads", 3: "Blok 3 · Meta", 4: "Blok 4 · TikTok, Reddit i LinkedIn" },
    blocks: {
      "google-brief-hydraulik": { block: 2, label: "Ćwiczenie 2" },
      "google-rounds-hydraulik": { block: 2, extra: true },
      "google-fix-agd": { block: 2, extra: true },
      "google-brief-karton": { block: 2, extra: true },
      "meta-brief-szprycha": { block: 3, label: "Ćwiczenie 3" },
      "tiktok-brief-kropka": { block: 4, label: "Ćwiczenie 4" },
      "reddit-brief-klawisz": { block: 4, extra: true },
      "tiktok-brief-knot": { block: 4, extra: true },
      "linkedin-brief-kadrowo": { block: 4, extra: true },
      "linkedin-fix-biuroliczy": { block: 4, extra: true },
    },
  },
];

/** Plan bloków dla wybranych zadań: tylko gdy to dokładnie zestaw z blokami (inaczej lista bez grup). */
export function presetBlocksFor(scenarios: string[]): { names: Record<number, string>; blocks: Record<string, PresetBlock> } | null {
  const set = new Set(scenarios);
  const p = presets.find((x) => x.blocks && x.scenarios.length === set.size && x.scenarios.every((id) => set.has(id)));
  return p?.blocks ? { names: p.blockNames ?? {}, blocks: p.blocks } : null;
}
