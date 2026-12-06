"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { gameMessages, gamePlayers, gameSessions, gameTeams, groups } from "@/db/schema";
import { requireGames } from "@/lib/auth-guard";
import { requireOwnGame } from "@/lib/game/lecturer";
import { db } from "@/lib/db";
import { applyClock, randomCode } from "@/lib/game/clock";
import { TEAM_EMOJIS } from "@/lib/game/copy";
import { TEAM_MODES, normalizeTeamName, pickTeamEmoji, teamNameProblem } from "@/lib/game/teams";
import { packMeta } from "@/lib/game/packs";
import { PACK_IDS } from "@/lib/game/packs/types";
import { CLOCK_MESSAGES } from "@/lib/game/i18n/dynamic";
import { addEvent, invalidateStandings, sessionById } from "@/lib/game/data";

const id = z.coerce.number().int().positive();

/** Id gry z formularza, o ile to gra zalogowanego prowadzącego. */
async function ownGameId(form: FormData): Promise<number> {
  const gameId = id.parse(form.get("id"));
  await requireOwnGame(gameId);
  return gameId;
}

export async function createGame(form: FormData) {
  const user = await requireGames();
  const input = z
    .object({
      title: z.string().trim().min(1).max(120),
      groupId: z.string().optional().transform((v) => (v ? Number(v) : null)),
      durationMin: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(5).max(720).optional()),
      unlimited: z.string().optional().transform((v) => v === "on"),
      maxTeamSize: z.coerce.number().int().min(1).max(12),
      cardsEnabled: z.string().optional().transform((v) => v === "on"),
      chatEnabled: z.string().optional().transform((v) => v === "on"),
      game: z.enum(PACK_IDS),
      teamMode: z.enum(TEAM_MODES).default("fixed"),
      maxTeams: z.coerce.number().int().min(1).max(12).default(8),
    })
    .parse(Object.fromEntries(form));
  // Bez limitu czasu: durationMin 0. „Wojna agencji” liczy rundy z czasu gry, więc zawsze ma limit.
  const { unlimited, durationMin, ...rest } = input;
  const noLimit = unlimited && packMeta(input.game).kind !== "agency";
  if (!noLimit && durationMin === undefined) throw new Error("Podaj czas gry albo zaznacz „Bez limitu czasu”.");
  const values = { ...rest, durationMin: noLimit ? 0 : (durationMin ?? 90) };
  const teams = Array.from({ length: 8 }, (_, i) => String(form.get(`team${i}`) ?? "").trim().slice(0, 40)).filter(Boolean);
  // Drużyny studentów: prowadzący może podać kilka na start, ale nie musi.
  if (values.teamMode === "fixed" && teams.length < 2) throw new Error("Potrzebne są co najmniej 2 drużyny.");
  if (teams.length > values.maxTeams) values.maxTeams = Math.min(12, teams.length);
  // Grupa (opcjonalna) musi należeć do tego samego prowadzącego.
  if (values.groupId !== null) {
    const [group] = await db.select({ id: groups.id }).from(groups).where(and(eq(groups.id, values.groupId), eq(groups.ownerId, user.id)));
    if (!group) throw new Error("Nie ma takiej grupy.");
  }

  let gameId = 0;
  for (let attempt = 0; attempt < 10 && !gameId; attempt++) {
    const rows = await db
      .insert(gameSessions)
      .values({ ...values, ownerId: user.id, code: randomCode() })
      .onConflictDoNothing()
      .returning({ id: gameSessions.id });
    gameId = rows[0]?.id ?? 0;
  }
  if (!gameId) throw new Error("Nie udało się wylosować wolnego kodu gry.");
  if (teams.length) await db.insert(gameTeams).values(teams.map((name, position) => ({ sessionId: gameId, name, emoji: TEAM_EMOJIS[position % TEAM_EMOJIS.length], position })));
  revalidatePath("/panel/gra");
  redirect(`/panel/gra/${gameId}`);
}

// Teksty w lib/game/i18n/dynamic.ts (feed u graczy jest tłumaczony); „start” bierze tekst z paczki gry.

export async function clockAction(form: FormData) {
  const gameId = await ownGameId(form);
  const action = z.enum(["start", "pause", "resume", "extend", "unlimit", "finish"]).parse(form.get("action"));
  const session = await sessionById(gameId);
  if (!session) return;
  if (action === "unlimit" && packMeta(session.game).kind === "agency") return;
  const change = applyClock(session, action, new Date());
  if (change) {
    await db.update(gameSessions).set(change).where(eq(gameSessions.id, gameId));
    const message = action === "start" ? packMeta(session.game).startMessage : CLOCK_MESSAGES[action];
    await addEvent({ sessionId: gameId, kind: "clock", message });
  }
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function toggleCards(form: FormData) {
  const gameId = await ownGameId(form);
  const session = await sessionById(gameId);
  if (!session) return;
  await db.update(gameSessions).set({ cardsEnabled: !session.cardsEnabled }).where(eq(gameSessions.id, gameId));
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function updatePlayer(form: FormData) {
  await requireGames();
  const input = z
    .object({
      id,
      gameId: id,
      nickname: z.string().trim().min(2).max(20),
      teamId: id,
      kicked: z.string().optional().transform((v) => v === "on"),
      muted: z.string().optional().transform((v) => v === "on"),
    })
    .parse(Object.fromEntries(form));
  await requireOwnGame(input.gameId);
  // Drużyna musi należeć do tej samej gry.
  const [team] = await db.select().from(gameTeams).where(and(eq(gameTeams.id, input.teamId), eq(gameTeams.sessionId, input.gameId)));
  if (!team) return;
  await db
    .update(gamePlayers)
    .set({ nickname: input.nickname, teamId: input.teamId, kicked: input.kicked, muted: input.muted })
    .where(and(eq(gamePlayers.id, input.id), eq(gamePlayers.sessionId, input.gameId)));
  invalidateStandings(input.gameId);
  revalidatePath(`/panel/gra/${input.gameId}`);
}

export async function deleteGame(form: FormData) {
  const gameId = await ownGameId(form);
  await db.delete(gameSessions).where(eq(gameSessions.id, gameId));
  revalidatePath("/panel/gra");
  redirect("/panel/gra");
}

export async function toggleChat(form: FormData) {
  const gameId = await ownGameId(form);
  const session = await sessionById(gameId);
  if (!session) return;
  await db.update(gameSessions).set({ chatEnabled: !session.chatEnabled }).where(eq(gameSessions.id, gameId));
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Ukrycie (albo przywrócenie) wiadomości z czatu. Nic nie jest kasowane. */
export async function toggleMessage(form: FormData) {
  await requireGames();
  const input = z.object({ id, gameId: id, hidden: z.enum(["0", "1"]) }).parse(Object.fromEntries(form));
  await requireOwnGame(input.gameId);
  await db
    .update(gameMessages)
    .set({ hidden: input.hidden === "1" })
    .where(and(eq(gameMessages.id, input.id), eq(gameMessages.sessionId, input.gameId)));
  revalidatePath(`/panel/gra/${input.gameId}`);
}

// ---- Drużyny w trakcie gry (prowadzący) -------------------------------------------------

/** Przełącznik „Studenci mogą zakładać drużyny” i limit liczby drużyn. */
export async function setTeamMode(form: FormData) {
  const gameId = await ownGameId(form);
  const input = z.object({ teamMode: z.enum(TEAM_MODES), maxTeams: z.coerce.number().int().min(1).max(12) }).parse({ teamMode: form.get("teamMode"), maxTeams: form.get("maxTeams") });
  await db.update(gameSessions).set(input).where(eq(gameSessions.id, gameId));
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function addTeam(form: FormData) {
  const gameId = await ownGameId(form);
  const name = String(form.get("name") ?? "");
  const teams = await db.select().from(gameTeams).where(eq(gameTeams.sessionId, gameId));
  const problem = teamNameProblem(name, teams.map((t) => t.name));
  if (problem) throw new Error(problem);
  await db.insert(gameTeams).values({ sessionId: gameId, name: normalizeTeamName(name), emoji: pickTeamEmoji(teams.map((t) => t.emoji)), position: Math.max(-1, ...teams.map((t) => t.position)) + 1 });
  invalidateStandings(gameId);
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function renameTeam(form: FormData) {
  const gameId = await ownGameId(form);
  const teamId = id.parse(form.get("teamId"));
  const name = String(form.get("name") ?? "");
  const teams = await db.select().from(gameTeams).where(eq(gameTeams.sessionId, gameId));
  const problem = teamNameProblem(name, teams.filter((t) => t.id !== teamId).map((t) => t.name));
  if (problem) throw new Error(problem);
  await db.update(gameTeams).set({ name: normalizeTeamName(name) }).where(and(eq(gameTeams.id, teamId), eq(gameTeams.sessionId, gameId)));
  invalidateStandings(gameId);
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Usuwa tylko drużynę bez graczy (z graczami najpierw trzeba ich przenieść). */
export async function deleteTeam(form: FormData) {
  const gameId = await ownGameId(form);
  const teamId = id.parse(form.get("teamId"));
  await db.execute(sql`DELETE FROM game_teams t WHERE t.id = ${teamId} AND t.session_id = ${gameId} AND NOT EXISTS (SELECT 1 FROM game_players p WHERE p.team_id = t.id)`);
  invalidateStandings(gameId);
  revalidatePath(`/panel/gra/${gameId}`);
}
