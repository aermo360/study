/** Lista zadań symulatora SEO i treści i preset na zajęcia (bez „server-only”, żeby testy mogły importować). */
import { CONTENT_BUILDERS, type ContentScenario, type ContentScenarioSummary } from "./scenarios";

const ENTRIES = CONTENT_BUILDERS.map((b) => ({ id: b().id, b }));

export function contentScenario(id: string): ContentScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b();
}

export function allContent(): ContentScenario[] {
  return CONTENT_BUILDERS.map((b) => b());
}

const summary = (s: ContentScenario): ContentScenarioSummary => ({ id: s.id, title: s.title, lead: s.lead, kind: s.kind, minutes: s.minutes, maxPoints: s.maxPoints });

export const CONTENT_SCENARIO_LIST: ContentScenarioSummary[] = allContent().filter((s) => s.ready).map(summary);

export const CONTENT_PRESETS: { id: string; label: string; scenarios: string[] }[] = [
  { id: "pwr-seo", label: "PWr: SEO i treści (frazy, podstrona, brief i artykuł)", scenarios: ["seo-keywords", "seo-page", "seo-article"] },
];
