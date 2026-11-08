/**
 * Postęp gracza: kolejka zadań w świecie, odblokowanie światów, rewanże, mapa opanowania pojęć.
 * Czyste funkcje: dostają zadania i odpowiedzi, nic nie czytają z bazy.
 */
import { isClean } from "./scoring";
import type { Task, WorldId } from "./types";

/** Odpowiedź gracza w wersji potrzebnej logice postępu. */
export type AnswerLite = {
  taskId: string;
  status: "open" | "solved" | "failed";
  isRematch: boolean;
  attempts: number;
  hintsUsed: number;
  solutionShown: boolean;
  /** Swipe: liczba trafionych stwierdzeń. */
  score: number | null;
  dueAfter: number | null;
  skippedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
};

/** Próg odblokowania następnego świata: 67% („six seven”, mem; wcześniej 70%). */
export const UNLOCK_SHARE = 0.67;

export const finished = (a: AnswerLite | undefined) => a !== undefined && a.status !== "open";

export function swipeFraction(task: Task, a: Pick<AnswerLite, "score">): number | undefined {
  return task.type === "swipe" ? (a.score ?? 0) / task.statements.length : undefined;
}

/** Czy ukończone zadanie poszło czysto (bez rewanżu). */
export function answerClean(task: Task, a: AnswerLite): boolean {
  return isClean(task, {
    correct: a.status === "solved",
    attempts: a.attempts,
    hintsUsed: a.hintsUsed,
    solutionShown: a.solutionShown,
    fraction: swipeFraction(task, a),
  });
}

/** Numery światów gry, rosnąco (z samych zadań, więc działa dla każdej paczki). */
export function worldIdsOf(tasks: Task[]): WorldId[] {
  return [...new Set(tasks.map((t) => t.world))].sort((a, b) => a - b);
}

export function mainTasks(tasks: Task[], world: WorldId): Task[] {
  return tasks.filter((t) => t.world === world && !t.rematch);
}

export type WorldProgress = {
  world: WorldId;
  total: number;
  done: number;
  solved: number;
  unlocked: boolean;
  complete: boolean;
};

export function worldProgress(tasks: Task[], answers: Map<string, AnswerLite>): WorldProgress[] {
  const result: WorldProgress[] = [];
  let prevOk = true;
  for (const id of worldIdsOf(tasks)) {
    const w = { id };
    const main = mainTasks(tasks, w.id);
    const done = main.filter((t) => finished(answers.get(t.id))).length;
    const solved = main.filter((t) => answers.get(t.id)?.status === "solved").length;
    const unlocked: boolean = prevOk;
    result.push({ world: w.id, total: main.length, done, solved, unlocked, complete: main.length > 0 && done === main.length });
    prevOk = unlocked && done >= Math.ceil(main.length * UNLOCK_SHARE);
  }
  return result;
}

/**
 * Czy rewanż już się „odrodził”: po N kolejnych ukończonych zadaniach w świecie albo gdy zadania główne
 * świata się skończyły (inaczej rewanż za jedno z ostatnich zadań, np. w krótkim świecie bossa, nie pojawiłby się nigdy).
 */
export function rematchDue(tasks: Task[], answers: Map<string, AnswerLite>, world: WorldId, dueAfter: number | null | undefined): boolean {
  if (finishedInWorld(tasks, answers, world) >= (dueAfter ?? 0)) return true;
  return mainTasks(tasks, world).every((t) => finished(answers.get(t.id)));
}

/** Ile zadań (głównych i rewanżów) gracz ukończył w świecie: zegar dla rewanżów. */
export function finishedInWorld(tasks: Task[], answers: Map<string, AnswerLite>, world: WorldId): number {
  return tasks.filter((t) => t.world === world && finished(answers.get(t.id))).length;
}

/**
 * Następne zadanie w świecie:
 * 1. rewanż, którego termin minął,
 * 2. zadania główne w kolejności (pominięte na końcu, w kolejności pomijania),
 * 3. pozostałe rewanże, gdy głównych już nie ma.
 */
export function nextTaskId(tasks: Task[], answers: Map<string, AnswerLite>, world: WorldId): string | null {
  const inWorld = tasks.filter((t) => t.world === world);
  const done = finishedInWorld(tasks, answers, world);
  const openRematches = inWorld
    .filter((t) => {
      const a = answers.get(t.id);
      return a?.isRematch && a.status === "open";
    })
    .sort((x, y) => answers.get(x.id)!.createdAt.getTime() - answers.get(y.id)!.createdAt.getTime());

  const due = openRematches.find((t) => (answers.get(t.id)!.dueAfter ?? 0) <= done);
  if (due) return due.id;

  const pending = mainTasks(tasks, world).filter((t) => !finished(answers.get(t.id)));
  const fresh = pending.filter((t) => !answers.get(t.id)?.skippedAt);
  if (fresh.length) return fresh[0].id;
  const skipped = pending.sort((x, y) => answers.get(x.id)!.skippedAt!.getTime() - answers.get(y.id)!.skippedAt!.getTime());
  if (skipped.length) return skipped[0].id;

  return openRematches[0]?.id ?? null;
}

/** Krótki, deterministyczny skrót tekstu (dobór odstępu rewanżu bez losowości). */
function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Rewanż po zadaniu: ten sam świat, wspólne pojęcie, jeszcze nieużyty; najlepiej innego typu. */
export function pickRematch(task: Task, tasks: Task[], used: Set<string>): Task | null {
  if (task.rematch || task.boss) return null;
  const candidates = tasks.filter(
    (t) => t.rematch && !used.has(t.id) && t.id !== task.id && t.concepts.some((c) => task.concepts.includes(c)),
  );
  const ordered = [
    ...candidates.filter((t) => t.world === task.world && t.type !== task.type),
    ...candidates.filter((t) => t.world === task.world && t.type === task.type),
    ...candidates.filter((t) => t.world !== task.world),
  ];
  return ordered[0] ?? null;
}

/** Rewanż pojawia się po 2 lub 3 kolejnych ukończonych zadaniach (czyli jako 3. albo 4. zadanie dalej). */
export function rematchDueAfter(doneInWorld: number, taskId: string): number {
  return doneInWorld + 2 + (hash(taskId) % 2);
}

export type Mastery = "green" | "yellow" | "red";

/**
 * Opanowanie pojęć: zielone (wszystko czysto), czerwone (był błąd i nie ma późniejszego czystego
 * zadania z tym pojęciem), żółte (był błąd, ale późniejszy rewanż albo zadanie poszło czysto).
 */
export function conceptMastery(tasks: Task[], answers: Map<string, AnswerLite>): Map<string, Mastery> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = [...answers.values()]
    .filter((a) => finished(a) && byId.has(a.taskId))
    .sort((a, b) => a.finishedAt!.getTime() - b.finishedAt!.getTime());
  const state = new Map<string, Mastery>();
  for (const a of done) {
    const task = byId.get(a.taskId)!;
    const clean = answerClean(task, a);
    for (const c of task.concepts) {
      const prev = state.get(c);
      if (!clean) state.set(c, "red");
      else if (prev === "red" || prev === "yellow") state.set(c, "yellow");
      else state.set(c, "green");
    }
  }
  return state;
}

/** Numer zadania do wyświetlenia: „3.7”, a rewanż „3.🔁”. */
export function taskNumber(tasks: Task[], task: Task): string {
  if (task.rematch) return `${task.world}.🔁`;
  return `${task.world}.${mainTasks(tasks, task.world).findIndex((t) => t.id === task.id) + 1}`;
}
