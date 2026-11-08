/** Bank zadań gry SEO („Bitwa o TOP 1”), w kolejności światów. */
import type { Task } from "../../types";
import { seoWorld1 } from "./world-1";
import { seoWorld2 } from "./world-2";
import { seoWorld3 } from "./world-3";
import { seoWorld4 } from "./world-4";
import { seoWorld5 } from "./world-5";
import { seoWorld6 } from "./world-6";

export const SEO_TASKS: Task[] = [...seoWorld1, ...seoWorld2, ...seoWorld3, ...seoWorld4, ...seoWorld5, ...seoWorld6];
