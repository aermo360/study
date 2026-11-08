/** Gra SEO: wszystkie zadania po ukraińsku. Tylko serwer (lib/game/packs/tasks.ts). */
import type { TasksTr } from "../../../i18n/content";
import { TASKS_1 } from "./tasks-1";
import { TASKS_2 } from "./tasks-2";
import { TASKS_3 } from "./tasks-3";
import { TASKS_4 } from "./tasks-4";
import { TASKS_5 } from "./tasks-5";
import { TASKS_6 } from "./tasks-6";

export const SEO_TASKS_UK: TasksTr = { ...TASKS_1, ...TASKS_2, ...TASKS_3, ...TASKS_4, ...TASKS_5, ...TASKS_6 };
