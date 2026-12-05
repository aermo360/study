/** Lista zadań symulatora SEO i treści i preset na zajęcia (bez „server-only”, żeby testy mogły importować). */
import { briefTask, calendarTask, funnelTask, gscTask, linksTask, localTask, napTask, reviewsTask, voiceTask, zmotTask } from "./decide";
import { articleTask, keywordsTask, pageTask, type ContentScenario, type ContentScenarioSummary } from "./scenarios";
import { pomelliTask } from "./pomelli";
import { snippetsTask } from "./snippets";

/**
 * Zajęcia PWr: jedno ćwiczenie na blok. Numer = blok dnia, ten sam co „Ćwiczenie N” na slajdach.
 * Blok 1 ma też krótkie ćwiczenie 1b w Pomelli, a „Wyniki w Google” to dodatek dla szybszych w bloku 3.
 */
const DAY: { b: () => ContentScenario; block: number; extra?: boolean; label?: string }[] = [
  { b: articleTask, block: 1 },
  { b: pomelliTask, block: 1, label: "Ćwiczenie 1b" },
  { b: keywordsTask, block: 2 },
  { b: pageTask, block: 3 },
  { b: snippetsTask, block: 3, extra: true },
  { b: localTask, block: 4 },
];

/**
 * Pojedyncze zadania na kartach z pierwszej wersji dnia: zostają, żeby stare zapisy i gry się otwierały,
 * ale nie ma ich na liście zadań ani w zestawach.
 */
const LEGACY: (() => ContentScenario)[] = [zmotTask, funnelTask, calendarTask, voiceTask, briefTask, napTask, reviewsTask, linksTask, gscTask];

const ENTRIES = [...DAY.map((d) => d.b), ...LEGACY].map((b) => ({ id: b().id, b }));
const BLOCK = new Map(DAY.map((d) => [d.b().id, { block: d.block, extra: !!d.extra, label: d.label }]));

export function contentScenario(id: string): ContentScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b();
}

/** Wszystkie zadania (także starsze), np. do testów. */
export function allContent(): ContentScenario[] {
  return ENTRIES.map((e) => e.b());
}

const summary = (s: ContentScenario): ContentScenarioSummary => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, minutes: s.minutes, maxPoints: s.maxPoints, block: BLOCK.get(s.id)?.block, extra: BLOCK.get(s.id)?.extra, label: BLOCK.get(s.id)?.label });

/** Lista do wyboru w panelu i w piaskownicy: tylko zadania dnia, w kolejności bloków. */
export const CONTENT_SCENARIO_LIST: ContentScenarioSummary[] = DAY.map((d) => d.b()).filter((s) => s.ready).map(summary);

/** Podsumowanie zadania po id (też dla starszych zadań w dawnych grach). */
export function contentSummary(id: string): ContentScenarioSummary | undefined {
  const s = contentScenario(id);
  return s ? summary(s) : undefined;
}

const B1 = ["seo-article", "c-pomelli"];
const B2 = ["seo-keywords"];
const B3 = ["seo-page", "seo-snippets"];
const B4 = ["c-lokalnie"];

export const CONTENT_PRESETS: { id: string; label: string; scenarios: string[] }[] = [
  { id: "pwr-seo-day", label: "PWr: cały dzień (ćwiczenia 1–4)", scenarios: [...B1, ...B2, ...B3, ...B4] },
  // Zestawy blokowe są narastające: przełączenie na kolejny blok nie zabiera studentom zadań z poprzednich (praca i wyniki zostają widoczne).
  { id: "pwr-b1", label: "Blok 1: brief i artykuł + Pomelli", scenarios: B1 },
  { id: "pwr-b2", label: "Bloki 1–2: + frazy i intencje", scenarios: [...B1, ...B2] },
  { id: "pwr-b3", label: "Bloki 1–3: + podstrona", scenarios: [...B1, ...B2, ...B3] },
  { id: "pwr-b4", label: "Bloki 1–4: + lokalnie i pomiar", scenarios: [...B1, ...B2, ...B3, ...B4] },
  { id: "pwr-seo", label: "Stary zestaw: frazy, podstrona, brief i artykuł", scenarios: ["seo-keywords", "seo-page", "seo-article"] },
];
