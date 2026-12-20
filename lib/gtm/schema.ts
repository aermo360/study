/** Walidacja kształtu obszaru roboczego GTM na granicy HTTP (autozapis, publikacja). Limity chronią bazę. */
import { z } from "zod";
import { BUILT_INS, CONSENT_TYPES, type GtmDoc } from "./model";

const id = z.string().min(1).max(40);
const name = z.string().max(200);
const text = (max: number) => z.string().max(max);
const op = z.enum([
  "equals",
  "contains",
  "startsWith",
  "endsWith",
  "regex",
  "regexI",
  "css",
  "lt",
  "lte",
  "gt",
  "gte",
  "notEquals",
  "notContains",
  "notStartsWith",
  "notEndsWith",
  "notRegex",
  "notRegexI",
  "notCss",
]);
const condition = z.object({ variable: text(200), op, value: text(500) });
const builtIn = z.enum(BUILT_INS.flatMap((g) => g.names) as [string, ...string[]]);
const consentType = z.enum(CONSENT_TYPES as [string, ...string[]]);

const trigger = z.object({
  id,
  name,
  type: z.enum(["consentInit", "init", "pageview", "domReady", "windowLoaded", "clickAll", "clickLinks", "formSubmit", "scrollDepth", "customEvent", "group"]),
  fireOn: z.enum(["all", "some"]),
  conditions: z.array(condition).max(20),
  eventName: text(200).optional(),
  eventRegex: z.boolean().optional(),
  scrollPercents: z.array(z.number().min(1).max(100)).max(20).optional(),
  groupIds: z.array(id).max(20).optional(),
  folder: text(40).optional(),
  notes: text(1000).optional(),
});

const paramRow = z.object({ name: text(200), value: text(1000) });
const paramValue = z.union([text(5000), z.boolean(), z.array(paramRow).max(40)]);

const tag = z.object({
  id,
  name,
  type: z.enum(["googleTag", "ga4Event", "adsConversion", "conversionLinker", "metaPixel", "tiktokPixel", "clarity", "html"]),
  params: z.record(z.string().max(40), paramValue).refine((p) => Object.keys(p).length <= 20, "Za dużo pól tagu"),
  firing: z.array(id).max(20),
  blocking: z.array(id).max(20),
  firingOption: z.enum(["oncePerEvent", "oncePerLoad", "unlimited"]),
  consent: z.object({ mode: z.enum(["notSet", "none", "require"]), types: z.array(consentType).max(4) }),
  paused: z.boolean(),
  folder: text(40).optional(),
  notes: text(1000).optional(),
});

const variable = z.object({
  id,
  name,
  type: z.enum(["dlv", "constant", "url", "lookup"]),
  dlvName: text(300).optional(),
  dlvVersion: z.union([z.literal(1), z.literal(2)]).optional(),
  defaultValue: text(500).optional(),
  value: text(1000).optional(),
  urlComponent: z.enum(["full", "protocol", "host", "port", "path", "query", "fragment"]).optional(),
  queryKey: text(200).optional(),
  urlSource: text(300).optional(),
  input: text(300).optional(),
  rows: z.array(z.object({ in: text(500), out: text(500) })).max(50).optional(),
  lookupDefault: text(500).optional(),
  folder: text(40).optional(),
  notes: text(1000).optional(),
});

const utm = z.object({ id, url: text(500), source: text(200), medium: text(200), campaign: text(200), content: text(200), term: text(200) });

export const docSchema = z.object({
  container: z.object({
    publicId: text(40),
    name: text(200),
    tags: z.array(tag).max(80),
    triggers: z.array(trigger).max(80),
    variables: z.array(variable).max(80),
    builtIns: z.array(builtIn).max(40),
    folders: z.array(z.object({ id, name })).max(30),
  }),
  utm: z.array(utm).max(10),
  site: z.object({ html: text(20_000) }).optional(),
});

/** Największy obszar roboczy w bajtach JSON (z zapasem: wzorcowe kontenery mają kilka KB). */
export const MAX_DOC_BYTES = 200_000;

export function parseDoc(x: unknown): GtmDoc | null {
  let size = 0;
  try {
    size = JSON.stringify(x ?? null).length;
  } catch {
    return null;
  }
  if (size > MAX_DOC_BYTES) return null;
  const r = docSchema.safeParse(x);
  return r.success ? (r.data as GtmDoc) : null;
}

export const versionMetaSchema = z.object({ name: text(200), description: text(2000) });
