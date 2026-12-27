/**
 * Ocena odpowiedzi na serwerze. Klucz nigdy nie wychodzi do przeglądarki przed ukończeniem zadania.
 * Zadania z kodem sprawdza przeglądarka (lib/game/checks.ts); tu tylko przyjmujemy listę zaliczonych reguł.
 */
import { z } from "zod";
import type { Task } from "./types";

export const answerPayload = z.union([
  z.object({ kind: z.literal("choice"), choice: z.number().int().min(0).max(200) }),
  z.object({ kind: z.literal("duel"), choice: z.enum(["a", "b"]) }),
  z.object({ kind: z.literal("swipe"), answers: z.array(z.boolean().nullable()).max(30) }),
  z.object({ kind: z.literal("order"), order: z.array(z.number().int().min(0).max(200)).max(50) }),
  z.object({ kind: z.literal("values"), values: z.array(z.string().max(200)).max(20) }),
  z.object({ kind: z.literal("picks"), picks: z.array(z.string().max(40)).max(50) }),
  z.object({ kind: z.literal("number"), value: z.number().finite() }),
  z.object({ kind: z.literal("text"), text: z.string().max(200) }),
  z.object({ kind: z.literal("code"), passed: z.array(z.string().max(60)).max(60), code: z.string().max(10_000) }),
]);
export type AnswerPayload = z.infer<typeof answerPayload>;

export type Verdict = {
  correct: boolean;
  /** Swipe: odsetek trafionych; score = liczba trafionych. */
  fraction?: number;
  score?: number;
  /** Swipe: wszystkie odpowiedzi w tę samą stronę (klikanie bez czytania), bez punktów. */
  oneSided?: boolean;
  /** Indeksy (albo id) części, które są jeszcze źle: podpowiedź po 2. błędzie. */
  wrong?: (number | string)[];
  /** Spot/hotspot: ile problemów jeszcze nie znaleziono. */
  missing?: number;
  /** Wybrana błędna opcja (quiz/kolor) albo wpisana wartość: do dopasowania `whyWrong`. */
  chosen?: number | string;
};

/** Porównanie wpisanego tekstu: bez wielkości liter, nawiasów ostrych, średnika i nadmiarowych spacji. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/^<\/?|\/?>$/g, "")
    .replace(/;+\s*$/, "")
    .replace(/\s*([:,()])\s*/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^["']|["']$/g, "")
    .trim();
}

export function accepts(list: string[], value: string): boolean {
  const v = normalize(value);
  return v !== "" && list.some((a) => normalize(a) === v);
}

const sameSet = <T>(a: T[], b: T[]) => a.length === b.length && a.every((x) => b.includes(x));

export function judge(task: Task, p: AnswerPayload): Verdict {
  switch (task.type) {
    case "quiz":
    case "color":
      if (p.kind !== "choice") break;
      return { correct: p.choice === task.answer, chosen: p.choice };
    case "duel":
      if (p.kind !== "duel") break;
      return { correct: p.choice === task.answer, chosen: p.choice };
    case "swipe": {
      if (p.kind !== "swipe") break;
      const wrong: number[] = [];
      task.statements.forEach((s, i) => {
        if (p.answers[i] !== s.fact) wrong.push(i);
      });
      const score = task.statements.length - wrong.length;
      const fraction = score / task.statements.length;
      // Klikanie w jedną stronę trafiałoby ok. połowę stwierdzeń. Liczymy je dopiero przy co najmniej połowie odpowiedzi, bo komuś mógł skończyć się czas.
      const given = p.answers.slice(0, task.statements.length).filter((a) => a !== null);
      const mixed = task.statements.some((s) => s.fact) && task.statements.some((s) => !s.fact);
      if (mixed && given.length * 2 >= task.statements.length && new Set(given).size === 1) return { correct: false, fraction: 0, score, wrong, oneSided: true };
      return { correct: fraction >= 0.75, fraction, score, wrong };
    }
    case "match":
    case "order": {
      if (p.kind !== "order") break;
      const n = task.type === "match" ? task.pairs.length : task.lines.length;
      if (p.order.length !== n) return { correct: false, wrong: [] };
      const wrong = p.order.flatMap((id, i) => (id === i ? [] : [i]));
      return { correct: wrong.length === 0, wrong };
    }
    case "cloze": {
      if (p.kind !== "values") break;
      const wrong = task.gaps.flatMap((g, i) => (accepts(g.accept, p.values[i] ?? "") ? [] : [i]));
      return { correct: wrong.length === 0, wrong };
    }
    case "spot": {
      if (p.kind !== "picks") break;
      const bugs = Object.keys(task.bugs);
      const picks = [...new Set(p.picks)];
      const wrong = picks.filter((x) => !bugs.includes(x));
      return { correct: sameSet(picks, bugs), wrong, missing: bugs.filter((b) => !picks.includes(b)).length };
    }
    case "hotspot": {
      if (p.kind !== "picks") break;
      const spots = Object.keys(task.spots);
      const picks = [...new Set(p.picks)];
      const wrong = picks.filter((x) => !spots.includes(x));
      return { correct: sameSet(picks, spots), wrong, missing: spots.filter((s) => !picks.includes(s)).length };
    }
    case "numeric":
      if (p.kind !== "number") break;
      return { correct: Math.abs(p.value - task.answer) <= (task.tolerance ?? 0.005), chosen: p.value };
    case "rebus":
      if (p.kind !== "text") break;
      return { correct: accepts(task.accept, p.text), chosen: p.text };
    case "code":
      if (p.kind !== "code") break;
      return { correct: task.rules.every((r) => p.passed.includes(r.id)), wrong: task.rules.filter((r) => !p.passed.includes(r.id)).map((r) => r.id) };
    case "selector":
      if (p.kind !== "code") break;
      return { correct: p.passed.includes("match") };
  }
  return { correct: false };
}
