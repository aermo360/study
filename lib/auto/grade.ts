/**
 * Ocena scenariusza automatyzacji: przebieg na wszystkich rekordach zadania (także ukrytych), sprawdzenia na efektach.
 * Wynik w kształcie Grade z lib/ads/model (panel, CSV i ranking jak w innych symulatorach).
 */
import type { Grade, GradeItem } from "../ads/model";
import { runScenario, validateScenario } from "./engine";
import type { AutoDoc, Run } from "./model";
import type { AutoScenario } from "./scenario-types";

export function runFor(s: AutoScenario, doc: AutoDoc): Run {
  return runScenario(doc.scenario, { records: s.records });
}

const RUN_FAILED = "Nie udało się uruchomić scenariusza na danych zadania.";

export function gradeDoc(s: AutoScenario, doc: AutoDoc): Grade {
  let run: Run;
  try {
    run = runFor(s, doc);
  } catch {
    return {
      pct: 0,
      points: 0,
      items: s.checks.map((c) => ({
        id: c.id,
        label: c.label,
        earned: 0,
        max: c.points,
        ok: false,
        why: RUN_FAILED,
        fix: c.fix,
      })),
    };
  }
  const items: GradeItem[] = s.checks.map((c) => {
    let r: number;
    try {
      const t = c.test(run, doc, s.records);
      r = typeof t === "boolean" ? (t ? 1 : 0) : Math.max(0, Math.min(1, t));
    } catch {
      r = 0;
    }
    const earned = Math.round(c.points * r * 10) / 10;
    return {
      id: c.id,
      label: c.label,
      earned,
      max: c.points,
      ok: r >= 0.999,
      why: c.why,
      fix: r >= 0.999 ? undefined : c.fix,
      slide: c.slide,
    };
  });
  const issues = validateScenario(doc.scenario).filter((i) => i.level === "error");
  if (issues.length) {
    items.push({
      id: "valid",
      label: "Scenariusz bez błędów",
      earned: 0,
      max: 0,
      ok: false,
      why: `W scenariuszu są błędy: ${issues
        .slice(0, 3)
        .map((i) => (i.module ? `moduł ${i.module}: ${i.message}` : i.message))
        .join("; ")}`,
      fix: "Popraw błędy pokazane przy włączaniu scenariusza.",
    });
  }
  const max = items.reduce((a, i) => a + i.max, 0);
  const earned = items.reduce((a, i) => a + i.earned, 0);
  const pct = max ? Math.round((earned / max) * 100) : 0;
  return { pct, points: Math.round((pct / 100) * s.maxPoints), items };
}

/** Kara za kolejne publikacje jak w pozostałych symulatorach (od drugiej −10%, najwyżej −30%). */
export function publishFactor(publishes: number): number {
  return Math.max(0.7, 1 - 0.1 * Math.max(0, publishes - 1));
}

export function withPublishPenalty(g: Grade, publishes: number, maxPoints: number): Grade {
  return {
    ...g,
    points: Math.round((g.pct / 100) * maxPoints * publishFactor(publishes)),
    attempt: publishes,
  };
}

export type StepProgress = { done: boolean | null; tip?: string };

/** Postęp kroków na szkicu (bez punktów): krok zrobiony, gdy wszystkie jego sprawdzenia przechodzą. */
export function progressOf(s: AutoScenario, doc: AutoDoc): StepProgress[] {
  const g = gradeDoc(s, doc);
  return s.steps.map((st) => {
    if (!st.checks.length) return { done: null };
    const failing = g.items.filter((i) => st.checks.includes(i.id)).find((i) => !i.ok);
    return failing ? { done: false, tip: failing.fix } : { done: true };
  });
}
