/**
 * Postęp questów i stan potworów wyliczany z odpowiedzi gracza (bez osobnego stanu na serwerze).
 */
import type { Quest, Region } from "./types";

export type TaskStatus = "open" | "solved" | "failed";

export type QuestProgress = { quest: Quest; done: number; total: number; complete: boolean; started: boolean };

const isDone = (s: TaskStatus | undefined) => s === "solved" || s === "failed";

export function questProgress(quest: Quest, statuses: Record<string, TaskStatus>, accepted: Set<string>): QuestProgress {
  const done = quest.taskIds.filter((id) => isDone(statuses[id])).length;
  // Quest liczy się jako przyjęty także wtedy, gdy gracz już walczył z jego potworem (np. po zmianie przeglądarki).
  const started = accepted.has(quest.id) || quest.taskIds.some((id) => statuses[id] !== undefined);
  return { quest, done, total: quest.taskIds.length, complete: done === quest.taskIds.length, started };
}

/** Potwór jest na mapie, gdy jego quest jest przyjęty, a zadanie nie zostało jeszcze ukończone. */
export function monsterVisible(region: Region, taskId: string, statuses: Record<string, TaskStatus>, accepted: Set<string>): boolean {
  if (isDone(statuses[taskId])) return false;
  const quest = region.quests.find((q) => q.taskIds.includes(taskId));
  return !quest || questProgress(quest, statuses, accepted).started;
}
