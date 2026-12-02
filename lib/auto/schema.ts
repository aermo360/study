/** Walidacja kształtu scenariusza automatyzacji na granicy HTTP (autozapis, publikacja, ocena). Limity chronią bazę. */
import { z } from "zod";
import type { AutoDoc } from "./model";
import { MODULE_DEFS } from "./modules";

const text = (max: number) => z.string().max(max);
const MODULE_TYPES = Object.keys(MODULE_DEFS) as [string, ...string[]];

const paramRow = z.object({ name: text(200), value: text(4000), type: text(20).optional(), values: text(500).optional() });
const paramValue = z.union([text(4000), z.number().finite(), z.boolean(), z.array(paramRow).max(40)]);

const moduleSchema = z.object({
  id: z.number().int().min(1).max(999),
  type: z.enum(MODULE_TYPES),
  label: text(120).optional(),
  params: z.record(z.string().max(40), paramValue).refine((p) => Object.keys(p).length <= 20, "Za dużo pól modułu"),
  onError: z.enum(["none", "ignore", "resume", "retry"]),
  fallback: z.array(paramRow).max(20).optional(),
});

const condition = z.object({
  left: text(500),
  op: z.enum(["equals", "notEquals", "contains", "notContains", "exists", "notExists", "gt", "lt", "startsWith", "isTrue", "isFalse"]),
  right: text(500),
});

const linkSchema = z.object({
  from: z.number().int().min(1).max(999),
  to: z.number().int().min(1).max(999),
  filter: z.object({ label: text(120), groups: z.array(z.array(condition).max(10)).max(10) }).optional(),
});

export const docSchema = z.object({
  scenario: z.object({
    name: text(200),
    modules: z.array(moduleSchema).max(40),
    links: z.array(linkSchema).max(60),
    schedule: z.object({ every: z.enum(["once", "day", "week", "month", "instant"]), day: text(20), time: text(10) }),
  }),
});

export const MAX_DOC_BYTES = 200_000;

export function parseDoc(x: unknown): AutoDoc | null {
  let size = 0;
  try {
    size = JSON.stringify(x ?? null).length;
  } catch {
    return null;
  }
  if (size > MAX_DOC_BYTES) return null;
  const r = docSchema.safeParse(x);
  if (!r.success) return null;
  const doc = r.data as AutoDoc;
  // Numery modułów unikalne, połączenia tylko między istniejącymi modułami.
  const ids = new Set(doc.scenario.modules.map((m) => m.id));
  if (ids.size !== doc.scenario.modules.length) return null;
  if (doc.scenario.links.some((l) => !ids.has(l.from) || !ids.has(l.to) || l.from === l.to)) return null;
  return doc;
}

export const versionMetaSchema = z.object({ name: text(200), description: text(2000) });
