/** Dostęp do bazy „Wyścigu wariantów” (przebiegi rund, ustawienia sesji). Tylko serwer. */
import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { abtestPlays, abtestSessionConfig, gameAnswers, gameEvents } from "@/db/schema";
import { db, type Db } from "@/lib/db";
import { addEvent, invalidateStandings } from "@/lib/game/data";
import { EMPTY_STATE, type PlayState, type RoundResult } from "./model";
import { ROUNDS } from "./rounds";

/** Połączenie albo otwarta transakcja. */
type Conn = Pick<Db, "insert" | "update">;

export type AbConfigRow = typeof abtestSessionConfig.$inferSelect;
export type AbPlayRow = typeof abtestPlays.$inferSelect;

export const DEFAULT_ROUNDS = ROUNDS.map((r) => r.id);

/** Ustawienia sesji (tworzone przy pierwszym odczycie: wszystkie rundy, odblokowana pierwsza). */
export async function abConfigOf(sessionId: number): Promise<AbConfigRow> {
  const [row] = await db.select().from(abtestSessionConfig).where(eq(abtestSessionConfig.sessionId, sessionId));
  if (row) return row;
  const [created] = await db.insert(abtestSessionConfig).values({ sessionId, rounds: DEFAULT_ROUNDS, unlocked: 1 }).onConflictDoNothing().returning();
  return created ?? (await db.select().from(abtestSessionConfig).where(eq(abtestSessionConfig.sessionId, sessionId)))[0];
}

export async function updateAbConfig(sessionId: number, patch: Partial<Pick<AbConfigRow, "rounds" | "unlocked" | "revealed">>): Promise<void> {
  await abConfigOf(sessionId);
  await db
    .update(abtestSessionConfig)
    .set({ ...patch, rev: sql`${abtestSessionConfig.rev} + 1`, updatedAt: new Date() })
    .where(eq(abtestSessionConfig.sessionId, sessionId));
  // Ślad odsłony w dzienniku gry (niewidoczny dla graczy): zostaje, gdy rzutnik wróci do rankingu.
  if (patch.revealed) await addEvent({ sessionId, kind: revealKind(patch.revealed), message: "Omówienie na rzutniku", teamOnly: true });
}

const revealKind = (roundId: string) => `ab:reveal:${roundId}`;

/** Czy prowadzący pokazał już omówienie tej rundy na rzutniku (teraz albo wcześniej). */
export async function wasRevealed(sessionId: number, roundId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: gameEvents.id })
    .from(gameEvents)
    .where(and(eq(gameEvents.sessionId, sessionId), eq(gameEvents.kind, revealKind(roundId))))
    .limit(1);
  return Boolean(row);
}

/** Rundy dostępne dla graczy: pierwsze `unlocked` z listy sesji. */
export function openRounds(config: AbConfigRow): string[] {
  return config.rounds.slice(0, Math.max(0, config.unlocked));
}

export function stateOf(row: AbPlayRow | null): PlayState {
  const s = row?.state;
  if (!s || typeof s !== "object") return { ...EMPTY_STATE };
  return { ...EMPTY_STATE, ...s, answers: s.answers && typeof s.answers === "object" ? s.answers : {} };
}

export async function playOf(playerId: number, roundId: string): Promise<AbPlayRow | null> {
  const [row] = await db
    .select()
    .from(abtestPlays)
    .where(and(eq(abtestPlays.playerId, playerId), eq(abtestPlays.roundId, roundId)));
  return row ?? null;
}

export async function playsOfPlayer(playerId: number): Promise<AbPlayRow[]> {
  return db.select().from(abtestPlays).where(eq(abtestPlays.playerId, playerId));
}

export async function playsOfSession(sessionId: number): Promise<AbPlayRow[]> {
  return db.select().from(abtestPlays).where(eq(abtestPlays.sessionId, sessionId));
}

/**
 * Zapis stanu rundy. `expect` chroni przed wyścigiem dwóch kart: zapis przejdzie tylko,
 * gdy w bazie jest nadal ten sam dzień i runda nie jest zakończona.
 */
export async function savePlay(sessionId: number, playerId: number, roundId: string, state: PlayState, expect: { day: number } | null, conn: Conn = db): Promise<boolean> {
  const now = new Date();
  if (!expect) {
    const [row] = await conn
      .insert(abtestPlays)
      .values({ sessionId, playerId, roundId, state, finishedAt: state.result ? now : null })
      .onConflictDoNothing()
      .returning({ id: abtestPlays.id });
    return Boolean(row);
  }
  const rows = await conn
    .update(abtestPlays)
    .set({ state, updatedAt: now, finishedAt: state.result ? now : null })
    .where(
      and(
        eq(abtestPlays.playerId, playerId),
        eq(abtestPlays.roundId, roundId),
        sql`(${abtestPlays.state}->>'day')::int = ${expect.day}`,
        sql`${abtestPlays.finishedAt} IS NULL`,
      ),
    )
    .returning({ id: abtestPlays.id });
  return rows.length > 0;
}

export async function recordAbPoints(sessionId: number, playerId: number, roundId: string, result: RoundResult, conn: Conn = db): Promise<void> {
  const now = new Date();
  const score = Math.round((result.points / Math.max(1, result.max)) * 100);
  await conn
    .insert(gameAnswers)
    .values({ playerId, taskId: `ab:${roundId}`, status: "solved", points: result.points, score, attempts: 1, finishedAt: now })
    .onConflictDoUpdate({
      target: [gameAnswers.playerId, gameAnswers.taskId],
      set: { status: "solved", points: result.points, score, finishedAt: now },
    });
  invalidateStandings(sessionId);
}

/** Koniec rundy: wynik i punkty do rankingu w jednej transakcji (albo zapisze się wszystko, albo nic). */
export async function finishPlay(sessionId: number, playerId: number, roundId: string, state: PlayState & { result: RoundResult }, expect: { day: number }): Promise<boolean> {
  const saved = await db.transaction(async (tx) => {
    if (!(await savePlay(sessionId, playerId, roundId, state, expect, tx))) return false;
    await recordAbPoints(sessionId, playerId, roundId, state.result, tx);
    return true;
  });
  // Ranking mógł się policzyć w trakcie transakcji, jeszcze bez tych punktów.
  invalidateStandings(sessionId);
  return saved;
}
