"use server";

/**
 * Akcje ucznia w symulatorze SEO i treści (paczka „content”). Tylko po polsku (paczka ma jeden język),
 * więc komunikaty są zwykłymi napisami. Ocena jest czysta: te same sprawdzenia co audyt na żywo.
 */
import { z } from "zod";
import type { ContentHome, OpenResult, ProgressResult, PublishResult, SaveResult } from "@/lib/content/api-types";
import * as data from "@/lib/content/data";
import { gradeDoc, progressOf, withPublishPenalty } from "@/lib/content/grade";
import { tryGuarded } from "@/lib/guarded";
import { publicContentScenario, type ContentScenario } from "@/lib/content/scenarios";
import type { ContentDoc } from "@/lib/content/model";
import { docProblem, parseDoc, versionMetaSchema } from "@/lib/content/schema";
import { contentScenario, contentSummary } from "@/lib/content/server";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.ContentConfigRow };

async function contentContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "content") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.contentConfigOf(session.id) };
}

function blocked(session: GameSessionRow): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.";
  if (status === "paused") return "Pauza: słuchamy prowadzącego.";
  if (status === "finished") return "Prowadzący zakończył grę. Wyniki zostały zapisane.";
  return null;
}

/** Zadanie z plikami: ocena liczy tylko pliki, które gracz naprawdę wgrał w tym zadaniu (id w dokumencie da się podrobić). */
async function withOwnFiles(ctx: Ctx, s: ContentScenario, doc: ContentDoc): Promise<ContentDoc> {
  if (s.kind !== "upload" || !doc.upload) return doc;
  const own = await data.fileIdsOf(ctx.player.id, s.id);
  return { ...doc, upload: { ...doc.upload, files: doc.upload.files.filter((f) => own.has(f.id)) } };
}

const expired = () => fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.");
const missing = () => fail("Tego zadania nie ma w tych zajęciach.");

function scenarioOf(ctx: Ctx, id: unknown): ContentScenario | null {
  if (typeof id !== "string" || !ctx.config.scenarios.includes(id)) return null;
  return contentScenario(id) ?? null;
}

export async function contentHome(code: string): Promise<{ ok: true; home: ContentHome & { nickname: string; emoji: string; status: string; rev: number } } | { ok: false; error: string }> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  const rows = await data.workspacesOfPlayer(ctx.player.id);
  const scenarios = ctx.config.scenarios.flatMap((id) => {
    const summary = contentSummary(id);
    if (!summary) return [];
    const row = rows.find((r) => r.scenarioId === id);
    const status: "new" | "draft" | "published" = !row ? "new" : row.publishes > 0 ? "published" : "draft";
    return [{ ...summary, status, pct: row?.grade?.pct ?? null, points: row?.grade?.points ?? null }];
  });
  return { ok: true, home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, rev: ctx.config.rev, scenarios } };
}

export async function contentOpen(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const versions = data.versionsOf(row);
  return {
    ok: true,
    opened: {
      scenario: publicContentScenario(s),
      draft: data.docOf(row.draft) ?? s.start,
      revision: row.revision,
      versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live: versions.at(-1)?.doc ?? null,
      publishes: row.publishes,
      grade: row.grade ?? null,
    },
  };
}

export async function contentSave(code: string, scenarioId: string, revision: number, draft: unknown): Promise<SaveResult> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`content-save:${ctx.player.id}`, 120, 60_000)) return fail("Za dużo zapisów naraz. Odczekaj chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const doc = parseDoc(draft);
  if (!doc) return fail(`Nie udało się zapisać. ${docProblem(draft) ?? "Nieprawidłowe dane pracy."}`);
  const rev = Number.isInteger(revision) ? revision : -1;
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const next = await data.saveContentDraft(row.id, rev, doc);
  if (next === null) {
    const fresh = (await data.workspaceOf(ctx.player.id, s.id))!;
    return { ok: false, error: "Praca zmieniła się w innej karcie.", conflict: true, revision: fresh.revision, draft: data.docOf(fresh.draft) ?? s.start };
  }
  return { ok: true, revision: next };
}

export async function contentPublish(code: string, scenarioId: string, draft: unknown, meta: unknown): Promise<PublishResult> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`content-publish:${ctx.player.id}`, 8, 60_000)) return fail("Za dużo oddań naraz. Odczekaj minutę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const parsed = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!parsed || !m.success) return fail(docProblem(draft) ?? "Nieprawidłowe dane pracy.");
  const doc = await withOwnFiles(ctx, s, parsed);

  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const graded = tryGuarded(`p${ctx.player.id}`, () => gradeDoc(s, doc));
  if (!graded.ok) return fail(graded.message);
  const grade = withPublishPenalty(graded.value, row.publishes + 1, s.maxPoints);
  const saved = await data.publishContent(row, doc, m.data, grade);
  if (!saved) return fail("Praca zmieniła się w innej karcie. Spróbuj oddać ją jeszcze raz.");
  await data.recordContentPoints(ctx.session.id, ctx.player.id, s.id, grade, saved.publishes);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "content:publish",
    message: `📝 ${ctx.player.emoji} ${ctx.player.nickname} oddał(a) zadanie: „${s.title}”.`,
  });
  const versions = data.versionsOf(saved);
  return {
    ok: true,
    grade,
    versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
    live: doc,
    publishes: saved.publishes,
    revision: saved.revision,
  };
}

export async function contentReset(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  await data.resetContent(row.id, s.start);
  return contentOpen(code, scenarioId);
}

/** „Sprawdź postęp”: które kroki zadania są zrobione na bieżącym szkicu (bez punktów, bez oddawania). */
export async function contentProgress(code: string, scenarioId: string, draft: unknown): Promise<ProgressResult> {
  const ctx = await contentContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`content-progress:${ctx.player.id}`, 10, 60_000)) return fail("Za często. Sprawdź postęp za chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const doc = parseDoc(draft);
  if (!doc) return fail(docProblem(draft) ?? "Nieprawidłowe dane pracy.");
  const own = await withOwnFiles(ctx, s, doc);
  const graded = tryGuarded(`p${ctx.player.id}`, () => progressOf(s, own));
  if (!graded.ok) return fail(graded.message);
  return { ok: true, steps: graded.value };
}
