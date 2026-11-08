import "server-only";
import { SEO_TASKS } from "../seo/tasks";
import { ALL_TASKS } from "../tasks";
import type { Task } from "../types";
import type { PackId } from "./types";

/** Zadania każdej gry (z kluczami odpowiedzi: tylko serwer). */
const TASKS: Record<PackId, Task[]> = { html: ALL_TASKS, seo: SEO_TASKS };
const BY_ID = new Map<PackId, Map<string, Task>>(Object.entries(TASKS).map(([k, list]) => [k as PackId, new Map(list.map((t) => [t.id, t]))]));

export function tasksOf(pack: PackId): Task[] {
  return TASKS[pack];
}

export function taskOf(pack: PackId, id: string): Task | undefined {
  return BY_ID.get(pack)?.get(id);
}
