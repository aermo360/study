import "server-only";
import { ALL_TASKS } from "./tasks";
import type { Task } from "./types";

const BY_ID = new Map(ALL_TASKS.map((t) => [t.id, t]));

export function allTasks(): Task[] {
  return ALL_TASKS;
}

export function getTask(id: string): Task | undefined {
  return BY_ID.get(id);
}
