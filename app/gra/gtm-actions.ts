"use server";

/**
 * Akcje ucznia w symulatorze Menedżera tagów (paczka „gtm”). Komunikaty tylko po polsku, bez funkcji tłumaczącej
 * (test przekładów gry sprawdza tłumaczone literały w app/gra, a symulator przekładów nie ma).
 */
import { z } from "zod";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import type { GtmHome, OpenResult, PublishResult, SaveResult } from "@/lib/gtm/api-types";
import * as data from "@/lib/gtm/data";
import { validateContainer } from "@/lib/gtm/engine";
import { gradeDoc, withPublishPenalty } from "@/lib/gtm/grade";
import { parseDoc, versionMetaSchema } from "@/lib/gtm/schema";
import { publicGtmScenario, type GtmScenario } from "@/lib/gtm/scenario-types";
import { GTM_SCENARIO_LIST, gtmScenario } from "@/lib/gtm/scenarios";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.GtmConfigRow };

async function gtmContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "gtm") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.gtmConfigOf(session.id) };
}

function blocked(session: GameSessionRow): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.";
  if (status === "paused") return "Pauza: słuchamy prowadzącego.";
  if (status === "finished") return "Czas minął. Wyniki zostały zapisane.";
  return null;
}

const expired = () => fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.");

function scenarioOf(ctx: Ctx, id: unknown): GtmScenario | null {
  if (typeof id !== "string" || !ctx.config.scenarios.includes(id)) return null;
  return gtmScenario(id) ?? null;
}

export async function gtmHome(code: string): Promise<{ ok: true; home: GtmHome & { nickname: string; emoji: string; status: string; rev: number } } | { ok: false; error: string }> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const rows = await data.workspacesOfPlayer(ctx.player.id);
  const scenarios = ctx.config.scenarios.flatMap((id) => {
    const summary = GTM_SCENARIO_LIST.find((s) => s.id === id);
    if (!summary) return [];
    const row = rows.find((r) => r.scenarioId === id);
    const status: "new" | "draft" | "published" = !row ? "new" : row.publishes > 0 ? "published" : "draft";
    return [{ ...summary, status, pct: row?.grade?.pct ?? null, points: row?.grade?.points ?? null }];
  });
  return { ok: true, home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, rev: ctx.config.rev, scenarios } };
}

export async function gtmOpen(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Tego zadania nie ma w tych zajęciach.");
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const versions = data.versionsOf(row);
  return {
    ok: true,
    opened: {
      scenario: publicGtmScenario(s),
      draft: data.docOf(row.draft) ?? s.start,
      revision: row.revision,
      versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live: versions.at(-1)?.doc ?? null,
      publishes: row.publishes,
      grade: row.grade ?? null,
    },
  };
}

export async function gtmSave(code: string, scenarioId: string, revision: number, draft: unknown): Promise<SaveResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`gtm-save:${ctx.player.id}`, 120, 60_000)) return fail("Za dużo zapisów naraz. Odczekaj chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Tego zadania nie ma w tych zajęciach.");
  const doc = parseDoc(draft);
  if (!doc) return fail("Nie udało się zapisać: nieprawidłowe dane kontenera.");
  const rev = Number.isInteger(revision) ? revision : -1;
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const next = await data.saveGtmDraft(row.id, rev, doc);
  if (next === null) {
    const fresh = (await data.workspaceOf(ctx.player.id, s.id))!;
    return { ok: false, error: "Obszar roboczy zmienił się w innej karcie.", conflict: true, revision: fresh.revision, draft: data.docOf(fresh.draft) ?? s.start };
  }
  return { ok: true, revision: next };
}

export async function gtmPublish(code: string, scenarioId: string, draft: unknown, meta: unknown): Promise<PublishResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`gtm-publish:${ctx.player.id}`, 8, 60_000)) return fail("Za dużo publikacji naraz. Odczekaj minutę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Tego zadania nie ma w tych zajęciach.");
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return fail("Nieprawidłowe dane kontenera.");
  const issues = validateContainer(doc.container).filter((i) => i.level === "error");
  if (issues.length && s.kind !== "utm") return { ok: false, error: "W kontenerze są błędy: popraw je przed publikacją.", issues };

  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const grade = withPublishPenalty(gradeDoc(s, doc), row.publishes + 1, s.maxPoints);
  const saved = await data.publishGtm(row, doc, m.data, grade);
  if (!saved) return fail("Obszar roboczy zmienił się w innej karcie. Spróbuj opublikować jeszcze raz.");
  await data.recordGtmPoints(ctx.session.id, ctx.player.id, s.id, grade, saved.publishes);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "gtm:publish",
    message: `🏷️ ${ctx.player.emoji} ${ctx.player.nickname} opublikował(a) kontener: „${s.title}”.`,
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

export async function gtmReset(code: string, scenarioId: string): Promise<OpenResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Tego zadania nie ma w tych zajęciach.");
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  await data.resetGtm(row.id, s.start);
  return gtmOpen(code, scenarioId);
}
