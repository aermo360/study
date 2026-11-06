/** Cały bank zadań gry, w kolejności światów. */
import type { Task } from "../types";
import { boss } from "./boss";
import { world1 } from "./world-1";
import { world2 } from "./world-2";
import { world3 } from "./world-3";
import { world4 } from "./world-4";
import { world5 } from "./world-5";
import { world6 } from "./world-6";

export const ALL_TASKS: Task[] = [...world1, ...world2, ...world3, ...world4, ...world5, ...world6, ...boss];
