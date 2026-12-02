/**
 * Lista zadań symulatora automatyzacji i presety na zajęcia. Bez „server-only”, żeby testy mogły to importować;
 * kod aplikacji importuje przez lib/auto/scenarios (index.ts), który pilnuje, że wzorce nie trafią do przeglądarki.
 */
import type { AutoScenario, AutoScenarioSummary } from "../scenario-types";
import { posts } from "./posts";
import { fixTickets, report, tickets } from "./ziarno";

const BUILDERS: (() => AutoScenario)[] = [tickets, report, posts, fixTickets];
const ENTRIES = BUILDERS.map((b) => ({ id: b().id, b }));

/** Świeża kopia zadania (wywołujący może ją zmieniać). */
export function autoScenario(id: string): AutoScenario | undefined {
  return ENTRIES.find((e) => e.id === id)?.b();
}

export function allAuto(): AutoScenario[] {
  return BUILDERS.map((b) => b());
}

const summary = (s: AutoScenario): AutoScenarioSummary => ({
  id: s.id,
  title: s.title,
  lead: s.lead,
  kind: s.kind,
  minutes: s.minutes,
  maxPoints: s.maxPoints,
});

export const AUTO_SCENARIO_LIST: AutoScenarioSummary[] = allAuto()
  .filter((s) => s.ready)
  .map(summary);

export const AUTO_PRESETS: {
  id: string;
  label: string;
  scenarios: string[];
}[] = [
  {
    id: "ai-automatyzacje",
    label: "AI w marketingu: automatyzacje (zgłoszenia, raport, posty, naprawa)",
    scenarios: ["auto-tickets", "auto-report", "auto-posts", "auto-fix"],
  },
];
