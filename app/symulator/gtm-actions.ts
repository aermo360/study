"use server";

/**
 * Piaskownica prowadzącego dla symulatora GTM: te same scenariusze co w grze, bez sesji i bazy.
 * Stan obszaru roboczego trzyma przeglądarka; serwer tylko ocenia publikację i podaje wzorzec.
 */
import { z } from "zod";
import { requireGames } from "@/lib/auth-guard";
import type { OpenedGtm, ProgressResult, PublishResult, VersionMeta } from "@/lib/gtm/api-types";
import { gtx, isLang, type Lang } from "@/lib/gtm/i18n";
import { validateContainer } from "@/lib/gtm/engine";
import { gradeDoc, progressOf, withPublishPenalty, withSite } from "@/lib/gtm/grade";
import { tryGuarded } from "@/lib/guarded";
import type { GtmDoc } from "@/lib/gtm/model";
import { parseDoc, versionMetaSchema } from "@/lib/gtm/schema";
import { publicGtmScenario, type GtmScenario } from "@/lib/gtm/scenario-types";
import { gtmScenario } from "@/lib/gtm/scenarios";
import { takeAttempt } from "@/lib/rate-limit";

export type GtmSandboxState = { draft: GtmDoc | null; versions: (VersionMeta & { doc: GtmDoc })[]; publishes: number };

const langOf = (lang: unknown): Lang => (isLang(lang) ? lang : "pl");

async function scenario(id: unknown, lang?: unknown): Promise<GtmScenario | null> {
  await requireGames();
  const parsed = z.string().max(80).safeParse(id);
  const l: Lang = isLang(lang) ? lang : "pl";
  return parsed.success ? (gtmScenario(parsed.data, l) ?? null) : null;
}

const limited = () => !takeAttempt("gtm-sandbox", 300, 60_000);

function lenient(stored: unknown): GtmSandboxState {
  const raw = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const draft = parseDoc(raw.draft);
  const versions: GtmSandboxState["versions"] = [];
  if (Array.isArray(raw.versions)) {
    for (const v of raw.versions.slice(-50)) {
      const meta = versionMetaSchema.safeParse(v);
      const doc = parseDoc((v as { doc?: unknown })?.doc);
      const n = Number((v as { n?: unknown })?.n);
      const at = String((v as { at?: unknown })?.at ?? "");
      if (meta.success && doc && Number.isFinite(n)) versions.push({ n, at, name: meta.data.name, description: meta.data.description, doc });
    }
  }
  const publishes = Math.max(0, Math.min(1000, Number(raw.publishes) || 0));
  return { draft, versions, publishes };
}

export async function gtmSandboxOpen(id: string, stored: unknown, lang?: string): Promise<{ ok: true; opened: OpenedGtm } | { ok: false; error: string }> {
  const L = langOf(lang);
  const s = await scenario(id, lang);
  if (!s) return { ok: false, error: gtx(L, "Nie ma takiego scenariusza.") };
  if (limited()) return { ok: false, error: gtx(L, "Za dużo żądań, spróbuj za chwilę.") };
  const st = lenient(stored);
  const live = st.versions.at(-1)?.doc ?? null;
  const graded = live ? tryGuarded(`sandbox:${id}`, () => gradeDoc(s, live, L)) : null;
  const grade = graded?.ok ? withPublishPenalty(graded.value, st.publishes, s.maxPoints) : null;
  return {
    ok: true,
    opened: {
      scenario: publicGtmScenario(s),
      draft: withSite(st.draft ?? s.start, s),
      revision: 0,
      versions: st.versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live,
      publishes: st.publishes,
      grade,
    },
  };
}

export async function gtmSandboxPublish(id: string, draft: unknown, meta: unknown, publishesBefore: number, versionsBefore: number, lang?: string): Promise<PublishResult> {
  const L = langOf(lang);
  const s = await scenario(id, lang);
  if (!s) return { ok: false, error: gtx(L, "Nie ma takiego scenariusza.") };
  if (limited()) return { ok: false, error: gtx(L, "Za dużo żądań, spróbuj za chwilę.") };
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return { ok: false, error: gtx(L, "Nieprawidłowy obszar roboczy.") };
  const issues = validateContainer(doc.container, L).filter((i) => i.level === "error");
  if (issues.length && s.kind !== "utm") return { ok: false, error: gtx(L, "W kontenerze są błędy: popraw je przed publikacją."), issues };
  const publishes = Math.max(0, Math.min(1000, Math.floor(publishesBefore) || 0)) + 1;
  const graded = tryGuarded(`sandbox:${id}`, () => gradeDoc(s, doc, L));
  if (!graded.ok) return { ok: false, error: gtx(L, graded.message) };
  const grade = withPublishPenalty(graded.value, publishes, s.maxPoints);
  const n = Math.max(0, Math.floor(versionsBefore) || 0) + 1;
  return { ok: true, grade, versions: [{ n, name: m.data.name, description: m.data.description, at: new Date().toISOString() }], live: doc, publishes, revision: 0 };
}

export async function gtmSandboxReference(id: string, lang?: string): Promise<{ ok: true; draft: GtmDoc } | { ok: false; error: string }> {
  const L = langOf(lang);
  const s = await scenario(id, lang);
  if (!s) return { ok: false, error: gtx(L, "Nie ma takiego scenariusza.") };
  return { ok: true, draft: s.reference };
}

export async function gtmSandboxProgress(id: string, draft: unknown, lang?: string): Promise<ProgressResult> {
  const L = langOf(lang);
  const s = await scenario(id, lang);
  if (!s) return { ok: false, error: gtx(L, "Nie ma takiego scenariusza.") };
  if (limited()) return { ok: false, error: gtx(L, "Za dużo żądań, spróbuj za chwilę.") };
  const doc = parseDoc(draft);
  if (!doc) return { ok: false, error: gtx(L, "Nieprawidłowy obszar roboczy.") };
  const graded = tryGuarded(`sandbox:${id}`, () => progressOf(s, doc, L));
  if (!graded.ok) return { ok: false, error: gtx(L, graded.message) };
  return { ok: true, steps: graded.value };
}
