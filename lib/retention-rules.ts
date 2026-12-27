/** Zasady przechowywania danych studentów: czyste funkcje (bez bazy), testy w retention-rules.test.ts. */
import type { Answers, Question } from "./tests/model";

export const RETENTION_MONTHS = 6;
export const REMOVED = "(usunięto)";

/** Dane z ostatnią aktywnością przed tą chwilą są za stare. Pół roku kalendarzowe wstecz, w UTC. */
export function retentionCutoff(now: Date): Date {
  const d = new Date(now);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - RETENTION_MONTHS);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

/** Pola kampanii, w które student wpisuje własny tekst albo wgrywa własny plik. Reszta to wybory z list. */
const FREE_TEXT = new Set([
  "name", "identity", "primaryText", "headline", "headlines", "description", "descriptions", "details", "body", "url", "urlParams", "text", "line1", "line2",
  "path1", "path2", "questions", "privacyUrl", "thankYou", "thankYouUrl", "keywords", "negatives", "callouts", "values", "phone", "trackingTemplate", "urlSuffix", "thumb",
]);

/** Kampania albo decyzja bez własnych tekstów studenta; układ, budżety i wybory zostają. */
export function scrubCampaign<T>(value: T): T {
  const walk = (v: unknown, free: boolean): unknown => {
    if (typeof v === "string") return free ? "" : v;
    if (Array.isArray(v)) return free && v.every((x) => typeof x === "string") ? [] : v.map((x) => walk(x, free));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, FREE_TEXT.has(k))]));
    return v;
  };
  return walk(value, false) as T;
}

/** Ocena bez wyjaśnień, które mogą cytować tekst studenta. Punkty i nazwy kryteriów zostają. */
export function scrubGrade<T extends { items?: { why?: string; fix?: string }[] } | null>(grade: T): T {
  if (!grade?.items) return grade;
  return { ...grade, items: grade.items.map((i) => ({ ...i, why: "", ...(i.fix === undefined ? {} : { fix: "" }) })) };
}

/** Odpowiedzi na pytania otwarte znikają; pozostałe są potrzebne do policzenia punktów z klucza. */
export function scrubAnswers(questions: Question[], answers: Answers): Answers {
  const scored = new Set(questions.filter((q) => q.kind !== "open").map((q) => q.id));
  return Object.fromEntries(
    Object.entries(answers).map(([id, a]) => {
      if (scored.has(id)) return [id, a];
      const empty = Array.isArray(a) ? a.every((x) => !x.trim()) : !a.trim();
      return [id, empty ? "" : REMOVED];
    }),
  );
}
