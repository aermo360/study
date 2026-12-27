"use server";

/**
 * Piaskownica prowadzącego dla symulatora SEO i treści: te same zadania co w grze, bez sesji i bazy.
 * Stan pracy trzyma przeglądarka; serwer ocenia oddanie i podaje wzorzec.
 */
import { z } from "zod";
import { requireGames } from "@/lib/auth-guard";
import type { OpenedContent, ProgressResult, PublishResult, VersionMeta } from "@/lib/content/api-types";
import { gradeDoc, progressOf, withPublishPenalty } from "@/lib/content/grade";
import { tryGuarded } from "@/lib/guarded";
import type { ContentDoc } from "@/lib/content/model";
import { publicContentScenario, type ContentScenario } from "@/lib/content/scenarios";
import { docProblem, parseDoc, versionMetaSchema } from "@/lib/content/schema";
import { contentScenario } from "@/lib/content/server";
import { takeAttempt } from "@/lib/rate-limit";

export type ContentSandboxState = { draft: ContentDoc | null; versions: (VersionMeta & { doc: ContentDoc })[]; publishes: number };

async function scenario(id: unknown): Promise<ContentScenario | null> {
  await requireGames();
  const parsed = z.string().max(80).safeParse(id);
  return parsed.success ? (contentScenario(parsed.data) ?? null) : null;
}

const limited = () => !takeAttempt("content-sandbox", 300, 60_000);

function lenient(stored: unknown): ContentSandboxState {
  const raw = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const draft = parseDoc(raw.draft);
  const versions: ContentSandboxState["versions"] = [];
  if (Array.isArray(raw.versions)) {
    for (const v of raw.versions.slice(-50)) {
      const meta = versionMetaSchema.safeParse(v);
      const doc = parseDoc((v as { doc?: unknown })?.doc);
      const n = Number((v as { n?: unknown })?.n);
      const at = String((v as { at?: unknown })?.at ?? "");
      if (meta.success && doc && Number.isFinite(n)) versions.push({ n, at, name: meta.data.name, description: meta.data.description, doc });
    }
  }
  return { draft, versions, publishes: Math.max(0, Math.min(1000, Number(raw.publishes) || 0)) };
}

export async function contentSandboxOpen(id: string, stored: unknown): Promise<{ ok: true; opened: OpenedContent } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const st = lenient(stored);
  const live = st.versions.at(-1)?.doc ?? null;
  const graded = live ? tryGuarded(`sandbox:${id}`, () => gradeDoc(s, live)) : null;
  return {
    ok: true,
    opened: {
      scenario: publicContentScenario(s),
      draft: st.draft ?? s.start,
      revision: 0,
      versions: st.versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live,
      publishes: st.publishes,
      grade: graded?.ok ? withPublishPenalty(graded.value, st.publishes, s.maxPoints) : null,
    },
  };
}

export async function contentSandboxPublish(id: string, draft: unknown, meta: unknown, publishesBefore: number, versionsBefore: number): Promise<PublishResult> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return { ok: false, error: docProblem(draft) ?? "Nieprawidłowe dane pracy." };
  const publishes = Math.max(0, Math.min(1000, Math.floor(publishesBefore) || 0)) + 1;
  const graded = tryGuarded(`sandbox:${id}`, () => gradeDoc(s, doc));
  if (!graded.ok) return { ok: false, error: graded.message };
  const grade = withPublishPenalty(graded.value, publishes, s.maxPoints);
  const n = Math.max(0, Math.floor(versionsBefore) || 0) + 1;
  return { ok: true, grade, versions: [{ n, name: m.data.name, description: m.data.description, at: new Date().toISOString() }], live: doc, publishes, revision: 0 };
}

export async function contentSandboxReference(id: string): Promise<{ ok: true; draft: ContentDoc } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  return { ok: true, draft: s.reference };
}

export async function contentSandboxProgress(id: string, draft: unknown): Promise<ProgressResult> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const doc = parseDoc(draft);
  if (!doc) return { ok: false, error: docProblem(draft) ?? "Nieprawidłowe dane pracy." };
  const graded = tryGuarded(`sandbox:${id}`, () => progressOf(s, doc));
  if (!graded.ok) return { ok: false, error: graded.message };
  return { ok: true, steps: graded.value };
}
