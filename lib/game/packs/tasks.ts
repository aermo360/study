import "server-only";
import type { Lang } from "../i18n";
import { localizeTask, type TasksTr } from "../i18n/content";
import { SEO_TASKS_RU } from "../seo/i18n/ru/tasks";
import { SEO_TASKS_UK } from "../seo/i18n/uk/tasks";
import { SEO_TASKS } from "../seo/tasks";
import { ALL_TASKS } from "../tasks";
import type { Task } from "../types";
import type { PackId } from "./types";

/** Zadania każdej gry (z kluczami odpowiedzi: tylko serwer). */
const TASKS: Record<PackId, Task[]> = { html: ALL_TASKS, seo: SEO_TASKS, ads: [], agencje: [], gtm: [], auto: [], content: [], abtest: [], clarity: [] };
const BY_ID = new Map<PackId, Map<string, Task>>(Object.entries(TASKS).map(([k, list]) => [k as PackId, new Map(list.map((t) => [t.id, t]))]));

export function tasksOf(pack: PackId): Task[] {
  return TASKS[pack];
}

/** Przekłady zadań (nakładki tekstu, klucze odpowiedzi bez zmian). */
export const TASKS_TR: Partial<Record<PackId, Partial<Record<Exclude<Lang, "pl">, TasksTr>>>> = {
  seo: { uk: SEO_TASKS_UK, ru: SEO_TASKS_RU },
};

/** Zadanie w języku gracza (bez przekładu: po polsku). */
export function taskOf(pack: PackId, id: string, lang: Lang = "pl"): Task | undefined {
  const task = BY_ID.get(pack)?.get(id);
  if (!task || lang === "pl") return task;
  return localizeTask(task, TASKS_TR[pack]?.[lang]?.[id]);
}
