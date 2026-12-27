/** Walidacja kształtu scenariusza automatyzacji na granicy HTTP (autozapis, publikacja, ocena). Limity chronią bazę. */
import { z } from "zod";
import type { AutoDoc } from "./model";
import { MODULE_DEFS } from "./modules";

/** Najdłuższy tekst w polu modułu (prompt, treść maila) i w filtrze: te same limity pokazuje edytor. */
export const MAX_FIELD = 4000;
export const MAX_CONDITION = 500;

const text = (max: number) => z.string().max(max);
const MODULE_TYPES = Object.keys(MODULE_DEFS) as [string, ...string[]];

const paramRow = z.object({ name: text(200), value: text(MAX_FIELD), type: text(20).optional(), values: text(500).optional() });
const paramValue = z.union([text(MAX_FIELD), z.number().finite(), z.boolean(), z.array(paramRow).max(40)]);

const moduleSchema = z.object({
  id: z.number().int().min(1).max(999),
  type: z.enum(MODULE_TYPES),
  label: text(120).optional(),
  params: z.record(z.string().max(40), paramValue).refine((p) => Object.keys(p).length <= 20, "Za dużo pól modułu"),
  onError: z.enum(["none", "ignore", "resume", "retry"]),
  fallback: z.array(paramRow).max(20).optional(),
});

const condition = z.object({
  left: text(MAX_CONDITION),
  op: z.enum(["equals", "notEquals", "contains", "notContains", "exists", "notExists", "gt", "lt", "startsWith", "isTrue", "isFalse"]),
  right: text(MAX_CONDITION),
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

/** Dlaczego praca się nie zapisuje, zdaniem dla studenta: które pole jest za długie (null = powód techniczny). */
export function docProblem(x: unknown): string | null {
  const r = docSchema.safeParse(x);
  const long = r.success ? undefined : r.error.issues.find((i) => i.code === "too_big" && i.origin === "string");
  if (!long || long.code !== "too_big") return null;
  const [, list, index, , key] = long.path;
  const m = list === "modules" ? (x as AutoDoc).scenario.modules[Number(index)] : undefined;
  const field = m ? MODULE_DEFS[m.type]?.fields.find((f) => f.key === key)?.label : undefined;
  const where = m ? `Pole ${field ? `„${field}” ` : ""}w module ${m.id}` : list === "links" ? "Tekst w filtrze" : "Jedno z pól";
  return `${where} jest za długi${list === "links" ? "" : "e"} (najwyżej ${long.maximum} znaków). Skróć tekst.`;
}

export const versionMetaSchema = z.object({ name: text(200), description: text(2000) });
