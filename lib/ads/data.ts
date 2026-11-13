/** Dostęp do bazy symulatora (kampanie uczniów, decyzje, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { adCampaigns, adDecisions, adSessionConfig, gameAnswers } from "@/db/schema";
import { db } from "@/lib/db";
import { invalidateStandings } from "@/lib/game/data";
import type { Campaign, Decision, Grade } from "./model";
import { campaignSchema, decisionSchema } from "./schema";
import type { Scenario } from "./scenario-types";
import { presets } from "./scenarios";

export type AdCampaignRow = typeof adCampaigns.$inferSelect;
export type AdConfigRow = typeof adSessionConfig.$inferSelect;

/** Ustawienia symulatora w sesji (tworzone przy pierwszym odczycie z presetem „Zajęcia 1”). */
export async function configOf(sessionId: number): Promise<AdConfigRow> {
  const [row] = await db.select().from(adSessionConfig).where(eq(adSessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db
    .insert(adSessionConfig)
    .values({ sessionId, scenarios: presets[0].scenarios })
    .onConflictDoNothing()
    .returning();
  return created ?? (await db.select().from(adSessionConfig).where(eq(adSessionConfig.sessionId, sessionId)))[0];
}

export async function updateConfig(sessionId: number, patch: Partial<Pick<AdConfigRow, "scenarios" | "pacing" | "simDay">>): Promise<void> {
  await configOf(sessionId);
  await db
    .update(adSessionConfig)
    .set({ ...patch, rev: sql`${adSessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(adSessionConfig.sessionId, sessionId));
}

/** Szkic i kampania z bazy przechodzą przez schemat: uszkodzony JSON nie wejdzie do logiki. */
export function parseCampaign(x: unknown): Campaign | null {
  const r = campaignSchema.safeParse(x);
  return r.success ? r.data : null;
}

export async function campaignOf(playerId: number, scenarioId: string): Promise<AdCampaignRow | null> {
  const [row] = await db.select().from(adCampaigns).where(and(eq(adCampaigns.playerId, playerId), eq(adCampaigns.scenarioId, scenarioId)));
  return row ?? null;
}

export async function campaignsOfPlayer(playerId: number): Promise<AdCampaignRow[]> {
  return db.select().from(adCampaigns).where(eq(adCampaigns.playerId, playerId));
}

export async function campaignsOfSession(sessionId: number): Promise<AdCampaignRow[]> {
  return db.select().from(adCampaigns).where(eq(adCampaigns.sessionId, sessionId)).orderBy(asc(adCampaigns.id));
}

export async function campaignById(id: number): Promise<AdCampaignRow | null> {
  const [row] = await db.select().from(adCampaigns).where(eq(adCampaigns.id, id));
  return row ?? null;
}

/** Kampania gracza w scenariuszu; przy pierwszym otwarciu ze szkicem startowym (rundy: od razu opublikowana). */
export async function ensureCampaign(sessionId: number, playerId: number, s: Scenario): Promise<AdCampaignRow> {
  const existing = await campaignOf(playerId, s.id);
  if (existing) return existing;
  const running = s.kind === "rounds";
  await db
    .insert(adCampaigns)
    .values({
      sessionId,
      playerId,
      scenarioId: s.id,
      platform: s.platform,
      draft: s.start,
      published: running ? s.start : null,
      publishedAt: running ? new Date() : null,
    })
    .onConflictDoNothing();
  return (await campaignOf(playerId, s.id))!;
}

/** Autozapis z optymistyczną blokadą: null = ktoś (inna karta) zapisał w międzyczasie. */
export async function saveDraft(id: number, revision: number, draft: Campaign): Promise<number | null> {
  const [row] = await db
    .update(adCampaigns)
    .set({ draft, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(adCampaigns.id, id), eq(adCampaigns.revision, revision)))
    .returning({ revision: adCampaigns.revision });
  return row?.revision ?? null;
}

export async function publish(id: number, draft: Campaign, grade: Grade): Promise<AdCampaignRow> {
  const [row] = await db
    .update(adCampaigns)
    .set({
      draft,
      published: draft,
      publishedAt: new Date(),
      publishes: sql`${adCampaigns.publishes} + 1`,
      revision: sql`${adCampaigns.revision} + 1`,
      grade,
      updatedAt: new Date(),
    })
    .where(eq(adCampaigns.id, id))
    .returning();
  return row;
}

export async function setGrade(id: number, grade: Grade): Promise<void> {
  await db.update(adCampaigns).set({ grade, updatedAt: new Date() }).where(eq(adCampaigns.id, id));
}

export async function setDay(id: number, day: number): Promise<void> {
  await db.update(adCampaigns).set({ day, updatedAt: new Date() }).where(eq(adCampaigns.id, id));
}

export async function resetCampaign(id: number, start: Campaign): Promise<void> {
  await db.update(adCampaigns).set({ draft: start, revision: sql`${adCampaigns.revision} + 1`, updatedAt: new Date() }).where(eq(adCampaigns.id, id));
}

export async function decisionsOf(campaignId: number): Promise<Decision[]> {
  const rows = await db.select().from(adDecisions).where(eq(adDecisions.campaignId, campaignId)).orderBy(asc(adDecisions.id));
  return rows.flatMap((r) => {
    const d = decisionSchema.safeParse(r.payload);
    return d.success ? [d.data] : [];
  });
}

export async function addDecision(campaignId: number, d: Decision): Promise<void> {
  await db.insert(adDecisions).values({ campaignId, day: d.day, payload: d });
}

/** Punkty ucznia za scenariusz trafiają do game_answers (task_id „ads:<scenariusz>”), więc liczą się w panelu i CSV. */
export async function recordPoints(sessionId: number, playerId: number, scenarioId: string, grade: Grade, attempts: number): Promise<void> {
  const now = new Date();
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId: `ads:${scenarioId}`, status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: grade.points, score: grade.pct, attempts, finishedAt: now },
    });
  invalidateStandings(sessionId);
}
