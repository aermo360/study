/** Dostęp do bazy symulatora automatyzacji (obszary robocze uczniów, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { autoSessionConfig, autoWorkspaces, gameAnswers } from "@/db/schema";
import { db } from "@/lib/db";
import { invalidateStandings } from "@/lib/game/data";
import type { Grade } from "../ads/model";
import type { AutoDoc, AutoVersion } from "./model";
import { parseDoc } from "./schema";
import type { AutoScenario } from "./scenario-types";
import { AUTO_PRESETS } from "./scenarios";

export type AutoWorkspaceRow = typeof autoWorkspaces.$inferSelect;
export type AutoConfigRow = typeof autoSessionConfig.$inferSelect;

const MAX_VERSIONS = 10;

/** Ustawienia sesji (tworzone przy pierwszym odczycie z pierwszym presetem). */
export async function autoConfigOf(sessionId: number): Promise<AutoConfigRow> {
  const [row] = await db.select().from(autoSessionConfig).where(eq(autoSessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db.insert(autoSessionConfig).values({ sessionId, scenarios: AUTO_PRESETS[0].scenarios }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(autoSessionConfig).where(eq(autoSessionConfig.sessionId, sessionId)))[0];
}

export async function setAutoScenarios(sessionId: number, scenarios: string[]): Promise<void> {
  await autoConfigOf(sessionId);
  await db
    .update(autoSessionConfig)
    .set({ scenarios, rev: sql`${autoSessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(autoSessionConfig.sessionId, sessionId));
}

export function docOf(x: unknown): AutoDoc | null {
  return parseDoc(x);
}

export function versionsOf(row: AutoWorkspaceRow): AutoVersion[] {
  return Array.isArray(row.versions) ? row.versions.filter((v) => v && typeof v.n === "number" && parseDoc(v.doc)) : [];
}

export async function workspaceOf(playerId: number, scenarioId: string): Promise<AutoWorkspaceRow | null> {
  const [row] = await db
    .select()
    .from(autoWorkspaces)
    .where(and(eq(autoWorkspaces.playerId, playerId), eq(autoWorkspaces.scenarioId, scenarioId)));
  return row ?? null;
}

export async function workspacesOfPlayer(playerId: number): Promise<AutoWorkspaceRow[]> {
  return db.select().from(autoWorkspaces).where(eq(autoWorkspaces.playerId, playerId));
}

export type AutoWorkspaceSummary = Pick<AutoWorkspaceRow, "id" | "playerId" | "scenarioId" | "grade" | "publishes">;

/** Panel, rzutnik i CSV: tylko ocena i liczba włączeń (bez szkiców i wersji, które bywają duże). */
export async function workspacesOfSession(sessionId: number): Promise<AutoWorkspaceSummary[]> {
  return db
    .select({ id: autoWorkspaces.id, playerId: autoWorkspaces.playerId, scenarioId: autoWorkspaces.scenarioId, grade: autoWorkspaces.grade, publishes: autoWorkspaces.publishes })
    .from(autoWorkspaces)
    .where(eq(autoWorkspaces.sessionId, sessionId))
    .orderBy(asc(autoWorkspaces.id));
}

export async function workspaceById(id: number): Promise<AutoWorkspaceRow | null> {
  const [row] = await db.select().from(autoWorkspaces).where(eq(autoWorkspaces.id, id));
  return row ?? null;
}

export async function ensureWorkspace(sessionId: number, playerId: number, s: AutoScenario): Promise<AutoWorkspaceRow> {
  const existing = await workspaceOf(playerId, s.id);
  if (existing) return existing;
  await db.insert(autoWorkspaces).values({ sessionId, playerId, scenarioId: s.id, draft: s.start }).onConflictDoNothing();
  return (await workspaceOf(playerId, s.id))!;
}

/** Autozapis z optymistyczną blokadą: null = inna karta zapisała w międzyczasie. */
export async function saveAutoDraft(id: number, revision: number, draft: AutoDoc): Promise<number | null> {
  const [row] = await db
    .update(autoWorkspaces)
    .set({ draft, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(autoWorkspaces.id, id), eq(autoWorkspaces.revision, revision)))
    .returning({ revision: autoWorkspaces.revision });
  return row?.revision ?? null;
}

/** Włączenie (publikacja) z blokadą optymistyczną: null = w międzyczasie zapisała inna karta (trzeba spróbować ponownie). */
export async function publishAuto(row: AutoWorkspaceRow, draft: AutoDoc, meta: { name: string; description: string }, grade: Grade): Promise<AutoWorkspaceRow | null> {
  const versions = versionsOf(row);
  const n = (versions.at(-1)?.n ?? 0) + 1;
  const next = [...versions, { n, name: meta.name, description: meta.description, at: new Date().toISOString(), doc: draft }].slice(-MAX_VERSIONS);
  const [saved] = await db
    .update(autoWorkspaces)
    .set({
      draft,
      versions: next,
      publishes: sql`${autoWorkspaces.publishes} + 1`,
      revision: sql`${autoWorkspaces.revision} + 1`,
      grade,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(autoWorkspaces.id, row.id), eq(autoWorkspaces.revision, row.revision)))
    .returning();
  return saved ?? null;
}

export async function resetAuto(id: number, start: AutoDoc): Promise<void> {
  await db
    .update(autoWorkspaces)
    .set({ draft: start, revision: sql`${autoWorkspaces.revision} + 1`, updatedAt: new Date() })
    .where(eq(autoWorkspaces.id, id));
}

/** Punkty za zadanie do game_answers (task_id „auto:<zadanie>”): liczą się w rankingu, panelu i CSV. */
export async function recordAutoPoints(sessionId: number, playerId: number, scenarioId: string, grade: Grade, attempts: number): Promise<void> {
  const now = new Date();
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId: `auto:${scenarioId}`, status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now },
    });
  invalidateStandings(sessionId);
}
