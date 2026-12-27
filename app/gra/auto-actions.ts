"use server";

/**
 * Akcje ucznia w symulatorze automatyzacji z AI (paczka „auto”). Tylko po polsku (paczka ma jeden język),
 * więc komunikaty są zwykłymi napisami. Ocena uruchamia scenariusz na wszystkich rekordach zadania (także ukrytych).
 */
import { z } from "zod";
import type { AutoHome, OpenResult, ProgressResult, PublishResult, SaveResult } from "@/lib/auto/api-types";
import * as data from "@/lib/auto/data";
import { validateScenario } from "@/lib/auto/engine";
import { gradeDoc, progressOf, withPublishPenalty } from "@/lib/auto/grade";
import { tryGuarded } from "@/lib/guarded";
import { docProblem, parseDoc, versionMetaSchema } from "@/lib/auto/schema";
import { publicAutoScenario, type AutoScenario } from "@/lib/auto/scenario-types";
import { AUTO_SCENARIO_LIST, autoScenario } from "@/lib/auto/scenarios";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.AutoConfigRow };

async function autoContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "auto") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.autoConfigOf(session.id) };
}

function blocked(session: GameSessionRow): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.";
  if (status === "paused") return "Pauza: słuchamy prowadzącego.";
  if (status === "finished") return "Prowadzący zakończył grę. Wyniki zostały zapisane.";
  return null;
}

const expired = () => fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.");
const missing = () => fail("Tego zadania nie ma w tych zajęciach.");

function scenarioOf(ctx: Ctx, id: unknown): AutoScenario | null {
  if (typeof id !== "string" || !ctx.config.scenarios.includes(id)) return null;
  return autoScenario(id) ?? null;
}

export async function autoHome(code: string): Promise<{ ok: true; home: AutoHome & { nickname: string; emoji: string; status: string; rev: number } } | { ok: false; error: string }> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  const rows = await data.workspacesOfPlayer(ctx.player.id);
  const scenarios = ctx.config.scenarios.flatMap((id) => {
    const summary = AUTO_SCENARIO_LIST.find((s) => s.id === id);
    if (!summary) return [];
    const row = rows.find((r) => r.scenarioId === id);
    const status: "new" | "draft" | "published" = !row ? "new" : row.publishes > 0 ? "published" : "draft";
    return [{ ...summary, status, pct: row?.grade?.pct ?? null, points: row?.grade?.points ?? null }];
  });
  return { ok: true, home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, rev: ctx.config.rev, scenarios } };
}

export async function autoOpen(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const versions = data.versionsOf(row);
  return {
    ok: true,
    opened: {
      scenario: publicAutoScenario(s),
      draft: data.docOf(row.draft) ?? s.start,
      revision: row.revision,
      versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live: versions.at(-1)?.doc ?? null,
      publishes: row.publishes,
      grade: row.grade ?? null,
    },
  };
}

export async function autoSave(code: string, scenarioId: string, revision: number, draft: unknown): Promise<SaveResult> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`auto-save:${ctx.player.id}`, 120, 60_000)) return fail("Za dużo zapisów naraz. Odczekaj chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const doc = parseDoc(draft);
  if (!doc) return fail(`Nie udało się zapisać. ${docProblem(draft) ?? "Nieprawidłowe dane scenariusza."}`);
  const rev = Number.isInteger(revision) ? revision : -1;
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const next = await data.saveAutoDraft(row.id, rev, doc);
  if (next === null) {
    const fresh = (await data.workspaceOf(ctx.player.id, s.id))!;
    return { ok: false, error: "Scenariusz zmienił się w innej karcie.", conflict: true, revision: fresh.revision, draft: data.docOf(fresh.draft) ?? s.start };
  }
  return { ok: true, revision: next };
}

export async function autoPublish(code: string, scenarioId: string, draft: unknown, meta: unknown): Promise<PublishResult> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`auto-publish:${ctx.player.id}`, 8, 60_000)) return fail("Za dużo włączeń naraz. Odczekaj minutę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return fail(docProblem(draft) ?? "Nieprawidłowe dane scenariusza.");
  const issues = validateScenario(doc.scenario).filter((i) => i.level === "error");
  if (issues.length) return { ok: false, error: "W scenariuszu są błędy: popraw je przed włączeniem.", issues };

  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const graded = tryGuarded(`p${ctx.player.id}`, () => gradeDoc(s, doc));
  if (!graded.ok) return fail(graded.message);
  const grade = withPublishPenalty(graded.value, row.publishes + 1, s.maxPoints);
  const saved = await data.publishAuto(row, doc, m.data, grade);
  if (!saved) return fail("Scenariusz zmienił się w innej karcie. Spróbuj włączyć go jeszcze raz.");
  await data.recordAutoPoints(ctx.session.id, ctx.player.id, s.id, grade, saved.publishes);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "auto:publish",
    message: `⚙️ ${ctx.player.emoji} ${ctx.player.nickname} włączył(a) scenariusz: „${s.title}”.`,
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

export async function autoReset(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  await data.resetAuto(row.id, s.start);
  return autoOpen(code, scenarioId);
}

/** „Sprawdź postęp”: które kroki zadania są zrobione na bieżącym szkicu (bez punktów, bez włączania). */
export async function autoProgress(code: string, scenarioId: string, draft: unknown): Promise<ProgressResult> {
  const ctx = await autoContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`auto-progress:${ctx.player.id}`, 10, 60_000)) return fail("Za często. Sprawdź postęp za chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return missing();
  const doc = parseDoc(draft);
  if (!doc) return fail(docProblem(draft) ?? "Nieprawidłowe dane scenariusza.");
  const graded = tryGuarded(`p${ctx.player.id}`, () => progressOf(s, doc));
  if (!graded.ok) return fail(graded.message);
  return { ok: true, steps: graded.value };
}
