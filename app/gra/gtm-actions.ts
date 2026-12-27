"use server";

/**
 * Akcje ucznia w symulatorze Menedżera tagów (paczka „gtm”). Komunikaty w języku gracza przez gtx(…)
 * (słownik lib/gtm/i18n, test lib/gtm/i18n/i18n.test.ts); ocena w bazie po polsku, uczeń dostaje ją przełożoną.
 */
import { z } from "zod";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import type { GtmHome, OpenResult, ProgressResult, PublishResult, SaveResult } from "@/lib/gtm/api-types";
import { gtmPack } from "@/lib/game/packs/gtm";
import { gtx, isLang, type Lang } from "@/lib/gtm/i18n";
import * as data from "@/lib/gtm/data";
import { validateContainer } from "@/lib/gtm/engine";
import { gradeDoc, localizeGrade, progressOf, withPublishPenalty, withSite } from "@/lib/gtm/grade";
import { tryGuarded } from "@/lib/guarded";
import { parseDoc, versionMetaSchema } from "@/lib/gtm/schema";
import { publicGtmScenario, type GtmScenario } from "@/lib/gtm/scenario-types";
import { gtmScenario, gtmScenarioList } from "@/lib/gtm/scenarios";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.GtmConfigRow; lang: Lang };

async function gtmContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "gtm") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  const lang: Lang = isLang(player.lang) && gtmPack.languages.includes(player.lang) ? player.lang : "pl";
  return { session, player, config: await data.gtmConfigOf(session.id), lang };
}

function blocked(session: GameSessionRow, lang: Lang): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return gtx(lang, "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.");
  if (status === "paused") return gtx(lang, "Pauza: słuchamy prowadzącego.");
  if (status === "finished") return gtx(lang, "Czas minął. Wyniki zostały zapisane.");
  return null;
}

// Bez sesji nie znamy języka gracza: klient przekłada ten tekst sam (t(r.error)).
const expired = () => fail(gtx("pl", "Sesja wygasła. Dołącz ponownie kodem i PIN-em."));

/** Scenariusz w języku gracza (treść) albo po polsku (`pl`: ocena zapisywana w bazie, panel prowadzącego). */
function scenarioOf(ctx: Ctx, id: unknown, pl = false): GtmScenario | null {
  if (typeof id !== "string" || !ctx.config.scenarios.includes(id)) return null;
  return gtmScenario(id, pl ? "pl" : ctx.lang) ?? null;
}

export async function gtmHome(code: string): Promise<{ ok: true; home: GtmHome & { nickname: string; emoji: string; status: string; rev: number } } | { ok: false; error: string }> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const rows = await data.workspacesOfPlayer(ctx.player.id);
  const list = gtmScenarioList(ctx.lang);
  const scenarios = ctx.config.scenarios.flatMap((id) => {
    const summary = list.find((s) => s.id === id);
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
  if (!s) return fail(gtx(ctx.lang, "Tego zadania nie ma w tych zajęciach."));
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const versions = data.versionsOf(row);
  return {
    ok: true,
    opened: {
      scenario: publicGtmScenario(s),
      draft: withSite(data.docOf(row.draft) ?? s.start, s),
      revision: row.revision,
      versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })),
      live: versions.at(-1)?.doc ?? null,
      publishes: row.publishes,
      grade: row.grade ? localizeGrade(row.grade, s, ctx.lang, versions.at(-1)?.doc) : null,
    },
  };
}

export async function gtmSave(code: string, scenarioId: string, revision: number, draft: unknown): Promise<SaveResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`gtm-save:${ctx.player.id}`, 120, 60_000)) return fail(gtx(ctx.lang, "Za dużo zapisów naraz. Odczekaj chwilę."));
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail(gtx(ctx.lang, "Tego zadania nie ma w tych zajęciach."));
  const doc = parseDoc(draft);
  if (!doc) return fail(gtx(ctx.lang, "Nie udało się zapisać: nieprawidłowe dane kontenera."));
  const rev = Number.isInteger(revision) ? revision : -1;
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  const next = await data.saveGtmDraft(row.id, rev, doc);
  if (next === null) {
    const fresh = (await data.workspaceOf(ctx.player.id, s.id))!;
    return { ok: false, error: gtx(ctx.lang, "Obszar roboczy zmienił się w innej karcie."), conflict: true, revision: fresh.revision, draft: data.docOf(fresh.draft) ?? s.start };
  }
  return { ok: true, revision: next };
}

export async function gtmPublish(code: string, scenarioId: string, draft: unknown, meta: unknown, revision: number): Promise<PublishResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  if (!takeAttempt(`gtm-publish:${ctx.player.id}`, 8, 60_000)) return fail(gtx(ctx.lang, "Za dużo publikacji naraz. Odczekaj minutę."));
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail(gtx(ctx.lang, "Tego zadania nie ma w tych zajęciach."));
  const doc = parseDoc(draft);
  const m = versionMetaSchema.safeParse(meta);
  if (!doc || !m.success) return fail(gtx(ctx.lang, "Nieprawidłowe dane kontenera."));
  const issues = validateContainer(doc.container, ctx.lang).filter((i) => i.level === "error");
  if (issues.length && s.kind !== "utm") return { ok: false, error: gtx(ctx.lang, "W kontenerze są błędy: popraw je przed publikacją."), issues };

  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  // Stara karta albo drugi komputer: bez tego publikacja nadpisałaby nowszy szkic.
  if (row.revision !== revision) return fail(gtx(ctx.lang, "Ta karta ma starszą wersję kontenera. Odśwież stronę (F5), sprawdź najnowszą wersję i opublikuj jeszcze raz."));
  // W bazie ocena po polsku (panel prowadzącego); uczeń dostaje ją w swoim języku.
  const sPl = scenarioOf(ctx, scenarioId, true)!;
  const graded = tryGuarded(`p${ctx.player.id}`, () => gradeDoc(sPl, doc));
  if (!graded.ok) return fail(gtx(ctx.lang, graded.message));
  const grade = withPublishPenalty(graded.value, row.publishes + 1, s.maxPoints);
  const saved = await data.publishGtm(row, doc, m.data, grade);
  if (!saved) return fail(gtx(ctx.lang, "Obszar roboczy zmienił się w innej karcie. Spróbuj opublikować jeszcze raz."));
  await data.recordGtmPoints(ctx.session.id, ctx.player.id, s.id, grade, saved.publishes);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "gtm:publish",
    message: `🏷️ ${ctx.player.emoji} ${ctx.player.nickname} opublikował(a) kontener: „${sPl.title}”.`,
  });
  const versions = data.versionsOf(saved);
  return {
    ok: true,
    grade: localizeGrade(grade, s, ctx.lang, doc),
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
  if (!s) return fail(gtx(ctx.lang, "Tego zadania nie ma w tych zajęciach."));
  const row = await data.ensureWorkspace(ctx.session.id, ctx.player.id, s);
  await data.resetGtm(row.id, s.start);
  return gtmOpen(code, scenarioId);
}

/** „Sprawdź postęp”: które kroki zadania są zrobione na bieżącym szkicu (bez punktów, bez publikacji). */
export async function gtmProgress(code: string, scenarioId: string, draft: unknown): Promise<ProgressResult> {
  const ctx = await gtmContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session, ctx.lang);
  if (stop) return fail(stop);
  if (!takeAttempt(`gtm-progress:${ctx.player.id}`, 10, 60_000)) return fail(gtx(ctx.lang, "Za często. Sprawdź postęp za chwilę."));
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail(gtx(ctx.lang, "Tego zadania nie ma w tych zajęciach."));
  const doc = parseDoc(draft);
  if (!doc) return fail(gtx(ctx.lang, "Nieprawidłowe dane kontenera."));
  const graded = tryGuarded(`p${ctx.player.id}`, () => progressOf(s, doc, ctx.lang));
  if (!graded.ok) return fail(gtx(ctx.lang, graded.message));
  return { ok: true, steps: graded.value };
}
