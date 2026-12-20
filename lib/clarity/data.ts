/** Dostęp do bazy „Detektywa z mapą cieplną” (przebiegi rund, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { clarityPlays, claritySessionConfig, gameAnswers } from "@/db/schema";
import { db } from "@/lib/db";
import { invalidateStandings } from "@/lib/game/data";
import { EMPTY_STATE, type PlayState, type RoundResult } from "./model";
import { ROUNDS } from "./rounds";

export type ClarityConfigRow = typeof claritySessionConfig.$inferSelect;
export type ClarityPlayRow = typeof clarityPlays.$inferSelect;

export const DEFAULT_ROUNDS = ROUNDS.map((r) => r.id);

/** Ustawienia sesji (tworzone przy pierwszym odczycie: wszystkie rundy, odblokowana pierwsza). */
export async function clarityConfigOf(sessionId: number): Promise<ClarityConfigRow> {
  const [row] = await db.select().from(claritySessionConfig).where(eq(claritySessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db.insert(claritySessionConfig).values({ sessionId, rounds: DEFAULT_ROUNDS, unlocked: 1 }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(claritySessionConfig).where(eq(claritySessionConfig.sessionId, sessionId)))[0];
}

export async function updateClarityConfig(sessionId: number, patch: Partial<Pick<ClarityConfigRow, "rounds" | "unlocked" | "revealed">>): Promise<void> {
  await clarityConfigOf(sessionId);
  await db
    .update(claritySessionConfig)
    .set({ ...patch, rev: sql`${claritySessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(claritySessionConfig.sessionId, sessionId));
}

/** Rundy dostępne dla graczy: pierwsze `unlocked` z listy sesji. */
export function openRounds(config: ClarityConfigRow): string[] {
  return config.rounds.slice(0, Math.max(0, config.unlocked));
}

export function stateOf(row: ClarityPlayRow | null): PlayState {
  const s = row?.state;
  if (!s || typeof s !== "object") return { ...EMPTY_STATE, seen: [] };
  return { ...EMPTY_STATE, ...s, seen: Array.isArray(s.seen) ? s.seen : [] };
}

export async function playOf(playerId: number, roundId: string): Promise<ClarityPlayRow | null> {
  const [row] = await db
    .select()
    .from(clarityPlays)
    .where(and(eq(clarityPlays.playerId, playerId), eq(clarityPlays.roundId, roundId)));
  return row ?? null;
}

export async function playsOfPlayer(playerId: number): Promise<ClarityPlayRow[]> {
  return db.select().from(clarityPlays).where(eq(clarityPlays.playerId, playerId));
}

export async function playsOfSession(sessionId: number): Promise<ClarityPlayRow[]> {
  return db.select().from(clarityPlays).where(eq(clarityPlays.sessionId, sessionId));
}

/**
 * Zapis stanu rundy. `expect` chroni przed wyścigiem dwóch kart: zapis przejdzie tylko,
 * gdy w bazie jest nadal ten sam krok i runda nie jest zakończona. Bez `expect`: pierwszy zapis (wstawienie wiersza).
 */
export async function savePlay(sessionId: number, playerId: number, roundId: string, state: PlayState, expect: { step: number } | null): Promise<boolean> {
  const now = new Date();
  if (!expect) {
    const [row] = await db
      .insert(clarityPlays)
      .values({ sessionId, playerId, roundId, state, finishedAt: state.result ? now : null })
      .onConflictDoNothing()
      .returning({ id: clarityPlays.id });
    return Boolean(row);
  }
  const rows = await db
    .update(clarityPlays)
    .set({ state, updatedAt: now, finishedAt: state.result ? now : null })
    .where(
      and(
        eq(clarityPlays.playerId, playerId),
        eq(clarityPlays.roundId, roundId),
        sql`(${clarityPlays.state}->>'step')::int = ${expect.step}`,
        sql`${clarityPlays.finishedAt} IS NULL`,
      ),
    )
    .returning({ id: clarityPlays.id });
  return rows.length > 0;
}

export async function recordClarityPoints(sessionId: number, playerId: number, roundId: string, result: RoundResult): Promise<void> {
  const now = new Date();
  const score = Math.round((result.points / Math.max(1, result.max)) * 100);
  await db
    .insert(gameAnswers)
    .values({ playerId, taskId: `cl:${roundId}`, status: "solved", points: result.points, score, attempts: 1, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: result.points, score, finishedAt: now },
    });
  invalidateStandings(sessionId);
}
