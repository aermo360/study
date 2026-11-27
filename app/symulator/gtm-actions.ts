"use server";

/**
 * Piaskownica prowadzącego dla symulatora GTM: te same scenariusze co w grze, bez sesji i bazy.
 * Stan obszaru roboczego trzyma przeglądarka; serwer tylko ocenia publikację i podaje wzorzec.
 */
import { z } from "zod";
import { requireGames } from "@/lib/auth-guard";
import type { OpenedGtm, PublishResult, VersionMeta } from "@/lib/gtm/api-types";
import { validateContainer } from "@/lib/gtm/engine";
import { gradeDoc, withPublishPenalty } from "@/lib/gtm/grade";
import type { GtmDoc } from "@/lib/gtm/model";
import { parseDoc, versionMetaSchema } from "@/lib/gtm/schema";
import { publicGtmScenario, type GtmScenario } from "@/lib/gtm/scenario-types";
import { gtmScenario } from "@/lib/gtm/scenarios";
import { takeAttempt } from "@/lib/rate-limit";

export type GtmSandboxState = { draft: GtmDoc | null; versions: (VersionMeta & { doc: GtmDoc })[]; publishes: number };

async function scenario(id: unknown): Promise<GtmScenario | null> {
  await requireGames();
  const parsed = z.string().max(80).safeParse(id);
  return parsed.success ? (gtmScenario(parsed.data) ?? null) : null;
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

export async function gtmSandboxOpen(id: string, stored: unknown): Promise<{ ok: true; opened: OpenedGtm } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego scenariusza." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const st = lenient(stored);
  const live = st.versions.at(-1)?.doc ?? null;
  const grade = live ? withPublishPenalty(gradeDoc(s, live), st.publishes, s.maxPoints) : null;
  return {
    ok: true,
    opened: {
      scenario: publicGtmScenario(s),
      draft: st.draft ?? s.start,
      revision: 0,
      versions: st.versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live,
      publishes: st.publishes,
      grade,
    },
  };
}

export async function gtmSandboxPublish(id: string, draft: unknown, meta: unknown, publishesBefore: number, versionsBefore: number): Promise<PublishResult> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego scenariusza." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return { ok: false, error: "Nieprawidłowy obszar roboczy." };
  const issues = validateContainer(doc.container).filter((i) => i.level === "error");
  if (issues.length && s.kind !== "utm") return { ok: false, error: "W kontenerze są błędy: popraw je przed publikacją.", issues };
  const publishes = Math.max(0, Math.min(1000, Math.floor(publishesBefore) || 0)) + 1;
  const grade = withPublishPenalty(gradeDoc(s, doc), publishes, s.maxPoints);
  const n = Math.max(0, Math.floor(versionsBefore) || 0) + 1;
  return { ok: true, grade, versions: [{ n, name: m.data.name, description: m.data.description, at: new Date().toISOString() }], live: doc, publishes, revision: 0 };
}

export async function gtmSandboxReference(id: string): Promise<{ ok: true; draft: GtmDoc } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego scenariusza." };
  return { ok: true, draft: s.reference };
}
