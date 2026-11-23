import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { gameAnswers, gameCards, gameEvents, gameMessages, gamePlayers, gameSessions, gameTeams } from "@/db/schema";
import { db } from "@/lib/db";
import { packMeta } from "./packs";
import { tasksOf } from "./packs/tasks";
import { effectiveClock } from "./clock";
import type { AnswerLite } from "./progress";
import { computeStandings, type SessionAnswer } from "./standings";

export type GameSessionRow = typeof gameSessions.$inferSelect;
export type GameTeamRow = typeof gameTeams.$inferSelect;
export type GamePlayerRow = typeof gamePlayers.$inferSelect;
export type GameAnswerRow = typeof gameAnswers.$inferSelect;

// ---- Ciasteczko gracza --------------------------------------------------------------

export const PLAYER_COOKIE = "study_gra";
export const PLAYER_COOKIE_MAX_AGE = 24 * 60 * 60;

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

export function newPlayerSecret(): { token: string; tokenHash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, tokenHash: sha256(token) };
}

export function newPin(): string {
  return String(randomInt(0, 10_000)).padStart(4, "0");
}

export function pinHash(sessionId: number, nickname: string, pin: string): string {
  return sha256(`${sessionId}:${nickname.toLowerCase()}:${pin}`);
}

function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

export function pinMatches(player: Pick<GamePlayerRow, "sessionId" | "nickname" | "pinHash">, pin: string): boolean {
  return safeEqualHex(player.pinHash, pinHash(player.sessionId, player.nickname, pin));
}

export async function setPlayerCookie(playerId: number, token: string): Promise<void> {
  (await cookies()).set(PLAYER_COOKIE, `${playerId}.${token}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PLAYER_COOKIE_MAX_AGE,
  });
}

/** Gracz z ciasteczka w danej sesji (null: brak, zły token, wyrzucony albo inna sesja). */
export async function currentPlayer(sessionId: number): Promise<GamePlayerRow | null> {
  const raw = (await cookies()).get(PLAYER_COOKIE)?.value;
  const m = raw && /^(\d{1,9})\.([A-Za-z0-9_-]{20,64})$/.exec(raw);
  if (!m) return null;
  const [player] = await db.select().from(gamePlayers).where(eq(gamePlayers.id, Number(m[1])));
  if (!player || player.kicked || player.sessionId !== sessionId) return null;
  return safeEqualHex(player.tokenHash, sha256(m[2])) ? player : null;
}

// ---- Odczyty ----------------------------------------------------------------------

export async function sessionByCode(code: string): Promise<GameSessionRow | null> {
  const [s] = await db.select().from(gameSessions).where(eq(gameSessions.code, code));
  return s ?? null;
}

export async function sessionById(id: number): Promise<GameSessionRow | null> {
  const [s] = await db.select().from(gameSessions).where(eq(gameSessions.id, id));
  return s ?? null;
}

/** Gry jednego prowadzącego, najnowsze najpierw. */
export async function listSessions(ownerId: number): Promise<GameSessionRow[]> {
  return db.select().from(gameSessions).where(eq(gameSessions.ownerId, ownerId)).orderBy(desc(gameSessions.createdAt));
}

export async function teamsOf(sessionId: number): Promise<GameTeamRow[]> {
  return db.select().from(gameTeams).where(eq(gameTeams.sessionId, sessionId)).orderBy(asc(gameTeams.position));
}

export async function playersOf(sessionId: number): Promise<GamePlayerRow[]> {
  return db.select().from(gamePlayers).where(eq(gamePlayers.sessionId, sessionId)).orderBy(asc(gamePlayers.createdAt));
}

export function toAnswerLite(a: GameAnswerRow): AnswerLite {
  return {
    taskId: a.taskId,
    status: a.status,
    isRematch: a.isRematch,
    attempts: a.attempts,
    hintsUsed: a.hintsUsed,
    solutionShown: a.solutionShown,
    score: a.score,
    dueAfter: a.dueAfter,
    skippedAt: a.skippedAt,
    finishedAt: a.finishedAt,
    createdAt: a.createdAt,
  };
}

export async function answersOf(playerId: number): Promise<Map<string, AnswerLite>> {
  const rows = await db.select().from(gameAnswers).where(eq(gameAnswers.playerId, playerId));
  return new Map(rows.map((a) => [a.taskId, toAnswerLite(a)]));
}

export async function sessionAnswers(sessionId: number): Promise<SessionAnswer[]> {
  const rows = await db
    .select({ a: gameAnswers })
    .from(gameAnswers)
    .innerJoin(gamePlayers, eq(gamePlayers.id, gameAnswers.playerId))
    .where(eq(gamePlayers.sessionId, sessionId));
  return rows.map(({ a }) => ({ ...toAnswerLite(a), playerId: a.playerId, points: a.points }));
}

export async function sessionCards(sessionId: number) {
  return db
    .select({ card: gameCards })
    .from(gameCards)
    .innerJoin(gameTeams, eq(gameTeams.id, gameCards.teamId))
    .where(eq(gameTeams.sessionId, sessionId))
    .then((rows) => rows.map((r) => r.card));
}

export async function heldCards(teamId: number) {
  return db
    .select()
    .from(gameCards)
    .where(and(eq(gameCards.teamId, teamId), isNull(gameCards.playedAt)))
    .orderBy(asc(gameCards.earnedAt));
}

export async function activeEffects(teamId: number, now: Date) {
  return db
    .select({ kind: gameCards.kind, effectUntil: gameCards.effectUntil, fromTeam: gameCards.teamId })
    .from(gameCards)
    .where(and(eq(gameCards.targetTeamId, teamId), eq(gameCards.blocked, false), gt(gameCards.effectUntil, now)));
}

/** Feed: zdarzenia publiczne i (dla gracza) zdarzenia tylko jego drużyny. */
export async function feedOf(sessionId: number, teamId: number | null, limit = 12) {
  const visible = teamId === null ? eq(gameEvents.teamOnly, false) : or(eq(gameEvents.teamOnly, false), eq(gameEvents.teamId, teamId));
  return db
    .select({ id: gameEvents.id, kind: gameEvents.kind, message: gameEvents.message, teamOnly: gameEvents.teamOnly, createdAt: gameEvents.createdAt })
    .from(gameEvents)
    .where(and(eq(gameEvents.sessionId, sessionId), visible))
    .orderBy(desc(gameEvents.id))
    .limit(limit);
}

export async function addEvent(e: typeof gameEvents.$inferInsert): Promise<void> {
  await db.insert(gameEvents).values(e);
}

// ---- Ranking z krótkim cache (wielu graczy odpytuje co 3 s) --------------------------------

type Standings = ReturnType<typeof computeStandings>;
const cache = new Map<number, { at: number; value: Standings }>();
const CACHE_MS = 1000;

/** Ranking sesji (z zadaniami jej gry). `game` = GameSessionRow.game. */
export async function standingsOf(sessionId: number, game: string, now = Date.now()): Promise<Standings> {
  const hit = cache.get(sessionId);
  if (hit && now - hit.at < CACHE_MS) return hit.value;
  const [teams, players, answers] = await Promise.all([teamsOf(sessionId), playersOf(sessionId), sessionAnswers(sessionId)]);
  const value = computeStandings(tasksOf(packMeta(game).id), teams, players, answers);
  cache.set(sessionId, { at: now, value });
  return value;
}

export function invalidateStandings(sessionId: number): void {
  cache.delete(sessionId);
}

export function clockOf(s: GameSessionRow, now = new Date()) {
  return effectiveClock(s, now);
}

export async function teamSizes(sessionId: number): Promise<Map<number, number>> {
  const players = await db
    .select({ teamId: gamePlayers.teamId })
    .from(gamePlayers)
    .where(and(eq(gamePlayers.sessionId, sessionId), eq(gamePlayers.kicked, false)));
  const m = new Map<number, number>();
  for (const p of players) m.set(p.teamId, (m.get(p.teamId) ?? 0) + 1);
  return m;
}

export async function playersByIds(ids: number[]) {
  if (!ids.length) return [];
  return db.select().from(gamePlayers).where(inArray(gamePlayers.id, ids));
}

// ---- Czat ---------------------------------------------------------------------------

export type ChatMessage = {
  id: number;
  channel: "team" | "all";
  playerId: number;
  nickname: string;
  emoji: string;
  teamName: string;
  teamEmoji: string;
  text: string;
  censored: boolean;
  hidden: boolean;
  at: string;
};

const chatColumns = {
  id: gameMessages.id,
  teamId: gameMessages.teamId,
  playerId: gameMessages.playerId,
  text: gameMessages.text,
  censored: gameMessages.censored,
  hidden: gameMessages.hidden,
  createdAt: gameMessages.createdAt,
  nickname: gamePlayers.nickname,
  emoji: gamePlayers.emoji,
  teamName: gameTeams.name,
  teamEmoji: gameTeams.emoji,
};

type ChatRow = { id: number; teamId: number | null; playerId: number; text: string; censored: boolean; hidden: boolean; createdAt: Date; nickname: string; emoji: string; teamName: string; teamEmoji: string };

const toChat = (r: ChatRow): ChatMessage => ({
  id: r.id,
  channel: r.teamId === null ? "all" : "team",
  playerId: r.playerId,
  nickname: r.nickname,
  emoji: r.emoji,
  teamName: r.teamName,
  teamEmoji: r.teamEmoji,
  text: r.text,
  censored: r.censored,
  hidden: r.hidden,
  at: r.createdAt.toISOString(),
});

/**
 * Wiadomości dla gracza: kanał „Wszyscy” i kanał jego drużyny, bez ukrytych przez prowadzącego.
 * `afterId` = ostatnia znana wiadomość (polling dociąga tylko nowe); bez niego 30 ostatnich.
 */
export async function chatFor(sessionId: number, teamId: number, afterId: number | null): Promise<ChatMessage[]> {
  const rows = await db
    .select(chatColumns)
    .from(gameMessages)
    .innerJoin(gamePlayers, eq(gamePlayers.id, gameMessages.playerId))
    .innerJoin(gameTeams, eq(gameTeams.id, gamePlayers.teamId))
    .where(
      and(
        eq(gameMessages.sessionId, sessionId),
        eq(gameMessages.hidden, false),
        or(isNull(gameMessages.teamId), eq(gameMessages.teamId, teamId)),
        afterId ? gt(gameMessages.id, afterId) : undefined,
      ),
    )
    .orderBy(desc(gameMessages.id))
    .limit(afterId ? 100 : 30);
  return rows.reverse().map(toChat);
}

/** Id wiadomości ukrytych przez prowadzącego: gracz usuwa je z już pobranej listy. */
export async function hiddenChatIds(sessionId: number): Promise<number[]> {
  const rows = await db
    .select({ id: gameMessages.id })
    .from(gameMessages)
    .where(and(eq(gameMessages.sessionId, sessionId), eq(gameMessages.hidden, true)));
  return rows.map((r) => r.id);
}

/** Cały czat sesji dla prowadzącego (oba kanały, także ukryte), od najnowszych. */
export async function chatLog(sessionId: number, limit = 150): Promise<ChatMessage[]> {
  const rows = await db
    .select(chatColumns)
    .from(gameMessages)
    .innerJoin(gamePlayers, eq(gamePlayers.id, gameMessages.playerId))
    .innerJoin(gameTeams, eq(gameTeams.id, gamePlayers.teamId))
    .where(eq(gameMessages.sessionId, sessionId))
    .orderBy(desc(gameMessages.id))
    .limit(limit);
  return rows.map(toChat);
}
