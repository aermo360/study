"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { gameMessages, gamePlayers, gameSessions, gameTeams } from "@/db/schema";
import { requireAuth } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { applyClock, randomCode, type ClockAction } from "@/lib/game/clock";
import { TEAM_EMOJIS } from "@/lib/game/copy";
import { packMeta } from "@/lib/game/packs";
import { PACK_IDS } from "@/lib/game/packs/types";
import { addEvent, invalidateStandings, sessionById } from "@/lib/game/data";

const id = z.coerce.number().int().positive();

export async function createGame(form: FormData) {
  await requireAuth();
  const input = z
    .object({
      title: z.string().trim().min(1).max(120),
      groupId: z.string().optional().transform((v) => (v ? Number(v) : null)),
      durationMin: z.coerce.number().int().min(5).max(240),
      maxTeamSize: z.coerce.number().int().min(1).max(12),
      cardsEnabled: z.string().optional().transform((v) => v === "on"),
      chatEnabled: z.string().optional().transform((v) => v === "on"),
      game: z.enum(PACK_IDS),
    })
    .parse(Object.fromEntries(form));
  const teams = Array.from({ length: 8 }, (_, i) => String(form.get(`team${i}`) ?? "").trim().slice(0, 40)).filter(Boolean);
  if (teams.length < 2) throw new Error("Potrzebne są co najmniej 2 drużyny.");

  let gameId = 0;
  for (let attempt = 0; attempt < 10 && !gameId; attempt++) {
    const rows = await db
      .insert(gameSessions)
      .values({ ...input, code: randomCode() })
      .onConflictDoNothing()
      .returning({ id: gameSessions.id });
    gameId = rows[0]?.id ?? 0;
  }
  if (!gameId) throw new Error("Nie udało się wylosować wolnego kodu gry.");
  await db.insert(gameTeams).values(teams.map((name, position) => ({ sessionId: gameId, name, emoji: TEAM_EMOJIS[position % TEAM_EMOJIS.length], position })));
  revalidatePath("/panel/gra");
  redirect(`/panel/gra/${gameId}`);
}

const CLOCK_MESSAGES: Record<ClockAction, string> = {
  start: "▶️ Start!", // tekst z paczki gry (PackMeta.startMessage)
  pause: "⏸️ Pauza. Słuchamy prowadzącego.",
  resume: "▶️ Gramy dalej!",
  extend: "⏱️ Dogrywka: +10 minut.",
  finish: "🏁 Koniec gry! Wyniki na rzutniku.",
};

export async function clockAction(form: FormData) {
  await requireAuth();
  const gameId = id.parse(form.get("id"));
  const action = z.enum(["start", "pause", "resume", "extend", "finish"]).parse(form.get("action"));
  const session = await sessionById(gameId);
  if (!session) return;
  const change = applyClock(session, action, new Date());
  if (change) {
    await db.update(gameSessions).set(change).where(eq(gameSessions.id, gameId));
    const message = action === "start" ? packMeta(session.game).startMessage : CLOCK_MESSAGES[action];
    await addEvent({ sessionId: gameId, kind: "clock", message });
  }
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function toggleCards(form: FormData) {
  await requireAuth();
  const gameId = id.parse(form.get("id"));
  const session = await sessionById(gameId);
  if (!session) return;
  await db.update(gameSessions).set({ cardsEnabled: !session.cardsEnabled }).where(eq(gameSessions.id, gameId));
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function updatePlayer(form: FormData) {
  await requireAuth();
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
  await requireAuth();
  const gameId = id.parse(form.get("id"));
  await db.delete(gameSessions).where(eq(gameSessions.id, gameId));
  revalidatePath("/panel/gra");
  redirect("/panel/gra");
}

export async function toggleChat(form: FormData) {
  await requireAuth();
  const gameId = id.parse(form.get("id"));
  const session = await sessionById(gameId);
  if (!session) return;
  await db.update(gameSessions).set({ chatEnabled: !session.chatEnabled }).where(eq(gameSessions.id, gameId));
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Ukrycie (albo przywrócenie) wiadomości z czatu. Nic nie jest kasowane. */
export async function toggleMessage(form: FormData) {
  await requireAuth();
  const input = z.object({ id, gameId: id, hidden: z.enum(["0", "1"]) }).parse(Object.fromEntries(form));
  await db
    .update(gameMessages)
    .set({ hidden: input.hidden === "1" })
    .where(and(eq(gameMessages.id, input.id), eq(gameMessages.sessionId, input.gameId)));
  revalidatePath(`/panel/gra/${input.gameId}`);
}
