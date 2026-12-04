/** Ocena pracy w symulatorze SEO i treści (kształt Grade z lib/ads/model, jak w innych symulatorach). */
import type { Grade, GradeItem } from "../ads/model";
import type { ContentDoc } from "./model";
import type { ContentScenario } from "./scenarios";

export function gradeDoc(s: ContentScenario, doc: ContentDoc): Grade {
  const items: GradeItem[] = s.checks.map((c) => {
    let r = 0;
    try {
      r = Math.max(0, Math.min(1, c.test(doc)));
    } catch {
      r = 0;
    }
    const earned = Math.round(c.points * r * 10) / 10;
    let fix: string | undefined;
    if (r < 0.999) {
      let extra = "";
      try {
        extra = c.detail?.(doc) ?? "";
      } catch {
        extra = "";
      }
      fix = extra ? `${c.fix} ${extra}` : c.fix;
    }
    return { id: c.id, label: c.label, earned, max: c.points, ok: r >= 0.999, why: c.why, fix, slide: c.slide };
  });
  const max = items.reduce((a, i) => a + i.max, 0);
  const pct = max ? Math.round((items.reduce((a, i) => a + i.earned, 0) / max) * 100) : 0;
  return { pct, points: Math.round((pct / 100) * s.maxPoints), items };
}

export function publishFactor(publishes: number): number {
  return Math.max(0.7, 1 - 0.1 * Math.max(0, publishes - 1));
}

export function withPublishPenalty(g: Grade, publishes: number, maxPoints: number): Grade {
  return { ...g, points: Math.round((g.pct / 100) * maxPoints * publishFactor(publishes)), attempt: publishes };
}

export type StepProgress = { done: boolean | null; tip?: string };

export function progressOf(s: ContentScenario, doc: ContentDoc): StepProgress[] {
  const g = gradeDoc(s, doc);
  return s.steps.map((st) => {
    if (!st.checks.length) return { done: null };
    const failing = g.items.filter((i) => st.checks.includes(i.id)).find((i) => !i.ok);
    return failing ? { done: false, tip: failing.fix } : { done: true };
  });
}
