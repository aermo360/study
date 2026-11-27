/** Dostęp do bazy symulatora GTM (obszary robocze uczniów, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { gameAnswers, gtmSessionConfig, gtmWorkspaces } from "@/db/schema";
import { db } from "@/lib/db";
import { invalidateStandings } from "@/lib/game/data";
import type { Grade } from "../ads/model";
import type { GtmDoc, GtmVersion } from "./model";
import { parseDoc } from "./schema";
import type { GtmScenario } from "./scenario-types";
import { GTM_PRESETS } from "./scenarios";

export type GtmWorkspaceRow = typeof gtmWorkspaces.$inferSelect;
export type GtmConfigRow = typeof gtmSessionConfig.$inferSelect;

const MAX_VERSIONS = 10;

/** Ustawienia sesji (tworzone przy pierwszym odczycie z pierwszym presetem). */
export async function gtmConfigOf(sessionId: number): Promise<GtmConfigRow> {
  const [row] = await db.select().from(gtmSessionConfig).where(eq(gtmSessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db.insert(gtmSessionConfig).values({ sessionId, scenarios: GTM_PRESETS[0].scenarios }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(gtmSessionConfig).where(eq(gtmSessionConfig.sessionId, sessionId)))[0];
}

export async function setGtmScenarios(sessionId: number, scenarios: string[]): Promise<void> {
  await gtmConfigOf(sessionId);
  await db
    .update(gtmSessionConfig)
    .set({ scenarios, rev: sql`${gtmSessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(gtmSessionConfig.sessionId, sessionId));
}

export function docOf(x: unknown): GtmDoc | null {
  return parseDoc(x);
}

export function versionsOf(row: GtmWorkspaceRow): GtmVersion[] {
  return Array.isArray(row.versions) ? row.versions.filter((v) => v && typeof v.n === "number" && parseDoc(v.doc)) : [];
}

export async function workspaceOf(playerId: number, scenarioId: string): Promise<GtmWorkspaceRow | null> {
  const [row] = await db.select().from(gtmWorkspaces).where(and(eq(gtmWorkspaces.playerId, playerId), eq(gtmWorkspaces.scenarioId, scenarioId)));
  return row ?? null;
}

export async function workspacesOfPlayer(playerId: number): Promise<GtmWorkspaceRow[]> {
  return db.select().from(gtmWorkspaces).where(eq(gtmWorkspaces.playerId, playerId));
}

export type GtmWorkspaceSummary = Pick<GtmWorkspaceRow, "id" | "playerId" | "scenarioId" | "grade" | "publishes">;

/** Panel, rzutnik i CSV: tylko ocena i liczba publikacji (bez szkiców i wersji, które bywają duże). */
export async function workspacesOfSession(sessionId: number): Promise<GtmWorkspaceSummary[]> {
  return db
    .select({ id: gtmWorkspaces.id, playerId: gtmWorkspaces.playerId, scenarioId: gtmWorkspaces.scenarioId, grade: gtmWorkspaces.grade, publishes: gtmWorkspaces.publishes })
    .from(gtmWorkspaces)
    .where(eq(gtmWorkspaces.sessionId, sessionId))
    .orderBy(asc(gtmWorkspaces.id));
}

export async function workspaceById(id: number): Promise<GtmWorkspaceRow | null> {
  const [row] = await db.select().from(gtmWorkspaces).where(eq(gtmWorkspaces.id, id));
  return row ?? null;
}

export async function ensureWorkspace(sessionId: number, playerId: number, s: GtmScenario): Promise<GtmWorkspaceRow> {
  const existing = await workspaceOf(playerId, s.id);
  if (existing) return existing;
  await db.insert(gtmWorkspaces).values({ sessionId, playerId, scenarioId: s.id, draft: s.start }).onConflictDoNothing();
  return (await workspaceOf(playerId, s.id))!;
}

/** Autozapis z optymistyczną blokadą: null = inna karta zapisała w międzyczasie. */
export async function saveGtmDraft(id: number, revision: number, draft: GtmDoc): Promise<number | null> {
  const [row] = await db
    .update(gtmWorkspaces)
    .set({ draft, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(gtmWorkspaces.id, id), eq(gtmWorkspaces.revision, revision)))
    .returning({ revision: gtmWorkspaces.revision });
  return row?.revision ?? null;
}

/** Publikacja z blokadą optymistyczną: null = w międzyczasie zapisała inna karta (trzeba spróbować ponownie). */
export async function publishGtm(row: GtmWorkspaceRow, draft: GtmDoc, meta: { name: string; description: string }, grade: Grade): Promise<GtmWorkspaceRow | null> {
  const versions = versionsOf(row);
  const n = (versions.at(-1)?.n ?? 0) + 1;
  const next = [...versions, { n, name: meta.name, description: meta.description, at: new Date().toISOString(), doc: draft }].slice(-MAX_VERSIONS);
  const [saved] = await db
    .update(gtmWorkspaces)
    .set({
      draft,
      versions: next,
      publishes: sql`${gtmWorkspaces.publishes} + 1`,
      revision: sql`${gtmWorkspaces.revision} + 1`,
      grade,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(gtmWorkspaces.id, row.id), eq(gtmWorkspaces.revision, row.revision)))
    .returning();
  return saved ?? null;
}

export async function resetGtm(id: number, start: GtmDoc): Promise<void> {
  await db.update(gtmWorkspaces).set({ draft: start, revision: sql`${gtmWorkspaces.revision} + 1`, updatedAt: new Date() }).where(eq(gtmWorkspaces.id, id));
}

/** Punkty za scenariusz do game_answers (task_id „gtm:<scenariusz>”): liczą się w rankingu, panelu i CSV. */
export async function recordGtmPoints(sessionId: number, playerId: number, scenarioId: string, grade: Grade, attempts: number): Promise<void> {
  const now = new Date();
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId: `gtm:${scenarioId}`, status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now },
    });
  invalidateStandings(sessionId);
}
