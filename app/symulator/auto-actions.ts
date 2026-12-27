"use server";

/**
 * Piaskownica prowadzącego dla symulatora automatyzacji: te same zadania co w grze, bez sesji i bazy.
 * Stan scenariusza trzyma przeglądarka; serwer ocenia publikację (także na rekordach ukrytych) i podaje wzorzec.
 */
import { z } from "zod";
import type { OpenedAuto, ProgressResult, PublishResult, VersionMeta } from "@/lib/auto/api-types";
import { validateScenario } from "@/lib/auto/engine";
import { gradeDoc, progressOf, withPublishPenalty } from "@/lib/auto/grade";
import { tryGuarded } from "@/lib/guarded";
import type { AutoDoc } from "@/lib/auto/model";
import { docProblem, parseDoc, versionMetaSchema } from "@/lib/auto/schema";
import { publicAutoScenario, type AutoScenario } from "@/lib/auto/scenario-types";
import { autoScenario } from "@/lib/auto/scenarios";
import { requireGames } from "@/lib/auth-guard";
import { takeAttempt } from "@/lib/rate-limit";

export type AutoSandboxState = { draft: AutoDoc | null; versions: (VersionMeta & { doc: AutoDoc })[]; publishes: number };

async function scenario(id: unknown): Promise<AutoScenario | null> {
  await requireGames();
  const parsed = z.string().max(80).safeParse(id);
  return parsed.success ? (autoScenario(parsed.data) ?? null) : null;
}

const limited = () => !takeAttempt("auto-sandbox", 300, 60_000);

function lenient(stored: unknown): AutoSandboxState {
  const raw = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const draft = parseDoc(raw.draft);
  const versions: AutoSandboxState["versions"] = [];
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

export async function autoSandboxOpen(id: string, stored: unknown): Promise<{ ok: true; opened: OpenedAuto } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const st = lenient(stored);
  const live = st.versions.at(-1)?.doc ?? null;
  const graded = live ? tryGuarded(`sandbox:${id}`, () => gradeDoc(s, live)) : null;
  const grade = graded?.ok ? withPublishPenalty(graded.value, st.publishes, s.maxPoints) : null;
  return {
    ok: true,
    opened: {
      scenario: publicAutoScenario(s),
      draft: st.draft ?? s.start,
      revision: 0,
      versions: st.versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live,
      publishes: st.publishes,
      grade,
    },
  };
}

export async function autoSandboxPublish(id: string, draft: unknown, meta: unknown, publishesBefore: number, versionsBefore: number): Promise<PublishResult> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return { ok: false, error: docProblem(draft) ?? "Nieprawidłowy scenariusz." };
  const issues = validateScenario(doc.scenario).filter((i) => i.level === "error");
  if (issues.length) return { ok: false, error: "W scenariuszu są błędy: popraw je przed włączeniem.", issues };
  const publishes = Math.max(0, Math.min(1000, Math.floor(publishesBefore) || 0)) + 1;
  const graded = tryGuarded(`sandbox:${id}`, () => gradeDoc(s, doc));
  if (!graded.ok) return { ok: false, error: graded.message };
  const grade = withPublishPenalty(graded.value, publishes, s.maxPoints);
  const n = Math.max(0, Math.floor(versionsBefore) || 0) + 1;
  return { ok: true, grade, versions: [{ n, name: m.data.name, description: m.data.description, at: new Date().toISOString() }], live: doc, publishes, revision: 0 };
}

export async function autoSandboxReference(id: string): Promise<{ ok: true; draft: AutoDoc } | { ok: false; error: string }> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  return { ok: true, draft: s.reference };
}

export async function autoSandboxProgress(id: string, draft: unknown): Promise<ProgressResult> {
  const s = await scenario(id);
  if (!s) return { ok: false, error: "Nie ma takiego zadania." };
  if (limited()) return { ok: false, error: "Za dużo żądań, spróbuj za chwilę." };
  const doc = parseDoc(draft);
  if (!doc) return { ok: false, error: docProblem(draft) ?? "Nieprawidłowy scenariusz." };
  const graded = tryGuarded(`sandbox:${id}`, () => progressOf(s, doc));
  if (!graded.ok) return { ok: false, error: graded.message };
  return { ok: true, steps: graded.value };
}
