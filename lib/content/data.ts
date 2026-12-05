/** Dostęp do bazy symulatora SEO i treści (obszary robocze uczniów, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { contentFiles, contentSessionConfig, contentWorkspaces, gameAnswers, type ContentVersion } from "@/db/schema";
import { db } from "@/lib/db";
import { invalidateStandings } from "@/lib/game/data";
import type { Grade } from "../ads/model";
import type { ContentDoc } from "./model";
import { CONTENT_PRESETS } from "./registry";
import type { ContentScenario } from "./scenarios";
import { parseDoc } from "./schema";

export type { ContentVersion };
export type ContentWorkspaceRow = typeof contentWorkspaces.$inferSelect;
export type ContentConfigRow = typeof contentSessionConfig.$inferSelect;

const MAX_VERSIONS = 10;

/** Ustawienia sesji (tworzone przy pierwszym odczycie z pierwszym presetem). */
export async function contentConfigOf(sessionId: number): Promise<ContentConfigRow> {
  const [row] = await db.select().from(contentSessionConfig).where(eq(contentSessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db.insert(contentSessionConfig).values({ sessionId, scenarios: CONTENT_PRESETS[0].scenarios }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(contentSessionConfig).where(eq(contentSessionConfig.sessionId, sessionId)))[0];
}

export async function setContentScenarios(sessionId: number, scenarios: string[]): Promise<void> {
  await contentConfigOf(sessionId);
  await db
    .update(contentSessionConfig)
    .set({ scenarios, rev: sql`${contentSessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(contentSessionConfig.sessionId, sessionId));
}

export function docOf(x: unknown): ContentDoc | null {
  return parseDoc(x);
}

export function versionsOf(row: ContentWorkspaceRow): ContentVersion[] {
  return Array.isArray(row.versions) ? row.versions.filter((v) => v && typeof v.n === "number" && parseDoc(v.doc)) : [];
}

export async function workspaceOf(playerId: number, scenarioId: string): Promise<ContentWorkspaceRow | null> {
  const [row] = await db
    .select()
    .from(contentWorkspaces)
    .where(and(eq(contentWorkspaces.playerId, playerId), eq(contentWorkspaces.scenarioId, scenarioId)));
  return row ?? null;
}

export async function workspacesOfPlayer(playerId: number): Promise<ContentWorkspaceRow[]> {
  return db.select().from(contentWorkspaces).where(eq(contentWorkspaces.playerId, playerId));
}

export type ContentWorkspaceSummary = Pick<ContentWorkspaceRow, "id" | "playerId" | "scenarioId" | "grade" | "publishes">;

/** Panel, rzutnik i CSV: tylko ocena i liczba oddań (bez szkiców i wersji, które bywają duże). */
export async function workspacesOfSession(sessionId: number): Promise<ContentWorkspaceSummary[]> {
  return db
    .select({ id: contentWorkspaces.id, playerId: contentWorkspaces.playerId, scenarioId: contentWorkspaces.scenarioId, grade: contentWorkspaces.grade, publishes: contentWorkspaces.publishes })
    .from(contentWorkspaces)
    .where(eq(contentWorkspaces.sessionId, sessionId))
    .orderBy(asc(contentWorkspaces.id));
}

export async function workspaceById(id: number): Promise<ContentWorkspaceRow | null> {
  const [row] = await db.select().from(contentWorkspaces).where(eq(contentWorkspaces.id, id));
  return row ?? null;
}

export async function ensureWorkspace(sessionId: number, playerId: number, s: ContentScenario): Promise<ContentWorkspaceRow> {
  const existing = await workspaceOf(playerId, s.id);
  if (existing) return existing;
  await db.insert(contentWorkspaces).values({ sessionId, playerId, scenarioId: s.id, draft: s.start }).onConflictDoNothing();
  return (await workspaceOf(playerId, s.id))!;
}

/** Autozapis z optymistyczną blokadą: null = inna karta zapisała w międzyczasie. */
export async function saveContentDraft(id: number, revision: number, draft: ContentDoc): Promise<number | null> {
  const [row] = await db
    .update(contentWorkspaces)
    .set({ draft, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(contentWorkspaces.id, id), eq(contentWorkspaces.revision, revision)))
    .returning({ revision: contentWorkspaces.revision });
  return row?.revision ?? null;
}

/** Oddanie pracy z blokadą optymistyczną: null = w międzyczasie zapisała inna karta (trzeba spróbować ponownie). */
export async function publishContent(row: ContentWorkspaceRow, draft: ContentDoc, meta: { name: string; description: string }, grade: Grade): Promise<ContentWorkspaceRow | null> {
  const versions = versionsOf(row);
  const n = (versions.at(-1)?.n ?? 0) + 1;
  const next = [...versions, { n, name: meta.name, description: meta.description, at: new Date().toISOString(), doc: draft }].slice(-MAX_VERSIONS);
  const [saved] = await db
    .update(contentWorkspaces)
    .set({
      draft,
      versions: next,
      publishes: sql`${contentWorkspaces.publishes} + 1`,
      revision: sql`${contentWorkspaces.revision} + 1`,
      grade,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(contentWorkspaces.id, row.id), eq(contentWorkspaces.revision, row.revision)))
    .returning();
  return saved ?? null;
}

export async function resetContent(id: number, start: ContentDoc): Promise<void> {
  await db
    .update(contentWorkspaces)
    .set({ draft: start, revision: sql`${contentWorkspaces.revision} + 1`, updatedAt: new Date() })
    .where(eq(contentWorkspaces.id, id));
}

/** Punkty za zadanie do game_answers (task_id „content:<zadanie>”): liczą się w rankingu, panelu i CSV. */
export async function recordContentPoints(sessionId: number, playerId: number, scenarioId: string, grade: Grade, attempts: number): Promise<void> {
  const now = new Date();
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId: `content:${scenarioId}`, status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now },
    });
  invalidateStandings(sessionId);
}

/* ------------------------------------------------------------------ pliki studentów (zadanie z Pomelli) */

export type ContentFileMeta = { id: string; playerId: number; scenarioId: string; name: string; mime: string; size: number; createdAt: Date };

export async function insertFile(f: { id: string; sessionId: number; playerId: number; scenarioId: string; name: string; mime: string; data: Buffer }): Promise<void> {
  await db.insert(contentFiles).values({ ...f, size: f.data.length });
}

export async function fileCount(playerId: number, scenarioId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(contentFiles)
    .where(and(eq(contentFiles.playerId, playerId), eq(contentFiles.scenarioId, scenarioId)));
  return row?.n ?? 0;
}

/** Id plików gracza w zadaniu: ocena liczy tylko pliki, które naprawdę wgrał. */
export async function fileIdsOf(playerId: number, scenarioId: string): Promise<Set<string>> {
  const rows = await db
    .select({ id: contentFiles.id })
    .from(contentFiles)
    .where(and(eq(contentFiles.playerId, playerId), eq(contentFiles.scenarioId, scenarioId)));
  return new Set(rows.map((r) => r.id));
}

export async function fileOf(id: string) {
  const [row] = await db.select().from(contentFiles).where(eq(contentFiles.id, id));
  return row ?? null;
}

/** Galeria w panelu: same metadane, bez bajtów. */
export async function filesOfSession(sessionId: number): Promise<ContentFileMeta[]> {
  return db
    .select({ id: contentFiles.id, playerId: contentFiles.playerId, scenarioId: contentFiles.scenarioId, name: contentFiles.name, mime: contentFiles.mime, size: contentFiles.size, createdAt: contentFiles.createdAt })
    .from(contentFiles)
    .where(eq(contentFiles.sessionId, sessionId))
    .orderBy(desc(contentFiles.createdAt));
}
