/** Lista zadań symulatora SEO i treści i preset na zajęcia (bez „server-only”, żeby testy mogły importować). */
import { briefTask, calendarTask, funnelTask, gscTask, linksTask, napTask, reviewsTask, voiceTask, zmotTask } from "./decide";
import { CONTENT_BUILDERS as BASE, keywordsTask, pageTask, type ContentScenario, type ContentScenarioSummary } from "./scenarios";
import { snippetsTask } from "./snippets";

/** Kolejność = kolejność na liście zadań: blok 1 (plan treści), 2 (frazy), 3 (podstrona i wyniki), 4 (lokalnie i pomiar), na końcu zadanie z artykułem. */
const CONTENT_BUILDERS: (() => ContentScenario)[] = [zmotTask, funnelTask, calendarTask, voiceTask, briefTask, keywordsTask, pageTask, snippetsTask, napTask, reviewsTask, linksTask, gscTask, ...BASE.filter((b) => b !== keywordsTask && b !== pageTask)];


const ENTRIES = CONTENT_BUILDERS.map((b) => ({ id: b().id, b }));

export function contentScenario(id: string): ContentScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b();
}

export function allContent(): ContentScenario[] {
  return CONTENT_BUILDERS.map((b) => b());
}

const summary = (s: ContentScenario): ContentScenarioSummary => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, minutes: s.minutes, maxPoints: s.maxPoints });

export const CONTENT_SCENARIO_LIST: ContentScenarioSummary[] = allContent().filter((s) => s.ready).map(summary);

const B1 = ["c-zmot", "c-lejek", "c-kalendarz", "c-glos", "c-brief"];
const B2 = ["seo-keywords"];
const B3 = ["seo-page", "seo-snippets"];
const B4 = ["c-nap", "c-opinie", "c-linki", "c-gsc"];

export const CONTENT_PRESETS: { id: string; label: string; scenarios: string[] }[] = [
  {
    id: "pwr-seo-day",
    label: "PWr: cały dzień (12 zadań w 4 blokach)",
    scenarios: [...B1, ...B2, ...B3, ...B4],
  },
  // Zestawy blokowe są narastające: przełączenie na kolejny blok nie zabiera studentom zadań z poprzednich (praca i wyniki zostają widoczne).
  { id: "pwr-b1", label: "Blok 1: plan treści (5 zadań)", scenarios: B1 },
  { id: "pwr-b2", label: "Bloki 1–2: + frazy i intencje", scenarios: [...B1, ...B2] },
  { id: "pwr-b3", label: "Bloki 1–3: + podstrona i wyniki w Google", scenarios: [...B1, ...B2, ...B3] },
  { id: "pwr-b4", label: "Bloki 1–4: + lokalnie, linki, Search Console", scenarios: [...B1, ...B2, ...B3, ...B4] },
  { id: "pwr-seo", label: "Stary zestaw: frazy, podstrona, brief i artykuł", scenarios: ["seo-keywords", "seo-page", "seo-article"] },
];
