/**
 * Punktacja gry: czyste funkcje, bez bazy i bez zegara (czas podawany z zewnątrz, w UTC).
 */
import { BOSS_WORLD, CODE_TYPES, SINGLE_SHOT, type Task } from "./types";

export const BASE_POINTS = { 1: 100, 2: 150, 3: 250 } as const;
export const BOSS_POINTS = 1000;
export const REMATCH_FACTOR = 0.5;
export const WORLD_FIRST_BONUS = 300;
export const BOSS_TEAM_BONUS = 1000;
/** Po tylu nieudanych „Sprawdź” w zadaniu z kodem można zobaczyć rozwiązanie. */
export const SOLUTION_AFTER_FAILS = 5;

export function basePoints(task: Pick<Task, "difficulty" | "world">): number {
  return task.world === BOSS_WORLD ? BOSS_POINTS : BASE_POINTS[task.difficulty];
}

/** Mnożnik serii: 3 poprawne pod rząd ×1,2, 5 i więcej ×1,5. `streak` liczy także bieżące zadanie. */
export function streakMultiplier(streak: number): number {
  if (streak >= 5) return 1.5;
  if (streak >= 3) return 1.2;
  return 1;
}

export type Outcome = {
  correct: boolean;
  /** Liczba prób łącznie z ostatnią (zadania z kodem: liczba kliknięć „Sprawdź”). */
  attempts: number;
  hintsUsed: number;
  solutionShown: boolean;
  isRematch: boolean;
  /** Swipe: odsetek trafionych stwierdzeń (0–1). */
  fraction?: number;
  /** Seria łącznie z tym zadaniem (0, gdy zadanie nieudane). */
  streak: number;
  /** Karta `!important`. */
  boost: boolean;
};

/** Mnożnik za próby i podpowiedzi, przed serią i rewanżem. */
export function attemptFactor(task: Pick<Task, "type">, o: Pick<Outcome, "correct" | "attempts" | "hintsUsed" | "solutionShown" | "fraction">): number {
  if (o.solutionShown) return 0;
  if (task.type === "swipe") return Math.max(0, Math.min(1, o.fraction ?? 0));
  if (!o.correct) return 0;
  const fails = Math.max(0, o.attempts - 1);
  if (SINGLE_SHOT.has(task.type)) return 1;
  if (CODE_TYPES.has(task.type)) {
    const hint = o.hintsUsed >= 2 ? 0.5 : o.hintsUsed === 1 ? 0.75 : 1;
    return Math.max(0.5, 1 - 0.1 * fails) * hint;
  }
  return Math.max(0.3, 1 - 0.3 * fails);
}

export function computePoints(task: Pick<Task, "type" | "difficulty" | "world">, o: Outcome): number {
  const factor = attemptFactor(task, o);
  if (factor === 0) return 0;
  let points = basePoints(task) * factor * streakMultiplier(o.streak);
  if (o.isRematch) points *= REMATCH_FACTOR;
  if (o.boost) points *= 2;
  return Math.round(points);
}

/** Zadanie zaliczone „czysto”: za pierwszym razem, bez podpowiedzi. Inaczej należy się rewanż. */
export function isClean(task: Pick<Task, "type">, o: Pick<Outcome, "correct" | "attempts" | "hintsUsed" | "solutionShown" | "fraction">): boolean {
  if (o.solutionShown || !o.correct || o.hintsUsed > 0) return false;
  if (task.type === "swipe") return (o.fraction ?? 0) >= 0.75;
  if (CODE_TYPES.has(task.type)) return o.attempts <= 2; // jedno potknięcie w kodzie to jeszcze nie problem
  return o.attempts <= 1;
}

/** Swipe liczy się do serii jako poprawny przy ≥ 75% trafień. */
export function countsAsCorrect(task: Pick<Task, "type">, correct: boolean, fraction?: number): boolean {
  return task.type === "swipe" ? (fraction ?? 0) >= 0.75 : correct;
}

export type FinishedAnswer = { correct: boolean; finishedAt: Date };

/** Seria: ile ostatnich ukończonych zadań z rzędu było poprawnych (od najnowszego). */
export function currentStreak(finished: FinishedAnswer[]): number {
  const sorted = [...finished].sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime());
  let n = 0;
  for (const a of sorted) {
    if (!a.correct) break;
    n++;
  }
  return n;
}

/** Najdłuższa seria w historii (nagroda „Najdłuższa seria”). */
export function longestStreak(finished: FinishedAnswer[]): number {
  const sorted = [...finished].sort((a, b) => a.finishedAt.getTime() - b.finishedAt.getTime());
  let best = 0;
  let run = 0;
  for (const a of sorted) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
