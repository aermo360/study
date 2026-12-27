"use server";

import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { gameAnswers, gameCards, gameEvents as gameEventsTable, gameMessages, gamePlayers, gameSessions, gameTeams } from "@/db/schema";
import { db } from "@/lib/db";
import { CARDS, MAX_CARDS_HELD, cooldownLeft, drawCard, earnsCard } from "@/lib/game/cards";
import { CODE_RE } from "@/lib/game/clock";
import { PLAYER_EMOJIS } from "@/lib/game/copy";
import {
  PLAYER_COOKIE,
  addEvent,
  answersOf,
  clockOf,
  currentPlayer,
  invalidateStandings,
  newPin,
  newPlayerSecret,
  pinHash,
  pinMatches,
  sessionByCode,
  setPlayerCookie,
  toAnswerLite,
  type GamePlayerRow,
  type GameSessionRow,
  type GameTeamRow,
} from "@/lib/game/data";
import { buildFeedback, type Feedback } from "@/lib/game/feedback";
import { answerPayload, judge, type AnswerPayload, type Verdict } from "@/lib/game/judge";
import {
  answerClean,
  conceptMastery,
  finished,
  finishedInWorld,
  rematchDue,
  mainTasks,
  nextTaskId,
  pickRematch,
  rematchDueAfter,
  worldProgress,
  type AnswerLite,
  type Mastery,
  type WorldProgress,
  taskNumber as numberOf,
} from "@/lib/game/progress";
import { fromPublic, publicTask, type PublicTask } from "@/lib/game/public";
import { SOLUTION_AFTER_FAILS, computePoints, countsAsCorrect, currentStreak } from "@/lib/game/scoring";
import { CODE_TYPES, SINGLE_SHOT, type Task, type WorldId } from "@/lib/game/types";
import { isLang, type Lang } from "@/lib/game/i18n";
import { tr } from "@/lib/game/i18n/ui";
import { packMeta } from "@/lib/game/packs";
import { taskOf, tasksOf } from "@/lib/game/packs/tasks";
import { worldOf, type PackMeta } from "@/lib/game/packs/types";
import { cookies, headers } from "next/headers";
import { clientKey, takeAttempt } from "@/lib/rate-limit";
import { ACHIEVEMENTS, isAchievement } from "@/lib/game/adventure/achievements";
import { markHelp } from "@/lib/game/presence";
import { censor, isOffensive } from "@/lib/game/censor";
import { TEAM_MESSAGES, canCreateTeam, normalizeTeamName, pickTeamEmoji, teamNameProblem } from "@/lib/game/teams";

export type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
/**
 * Brak ważnej sesji gracza: jego języka nie znamy, więc komunikat idzie po polsku,
 * a klient tłumaczy go słownikiem przy wyświetleniu (`t(error)`).
 */
const expired = () => fail(tr("pl", "Sesja gracza wygasła. Dołącz ponownie."));

/** Id z żądania: liczba całkowita mieszcząca się w kolumnie `integer`, inaczej 0 (takiego wiersza nie ma). */
const idOf = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 2_147_483_647 ? v : 0);

const codeSchema = z.string().trim().toUpperCase().regex(CODE_RE);
const nicknameSchema = (lang: Lang) =>
  z
    .string()
    .trim()
    .min(2, tr(lang, "Nick: co najmniej 2 znaki."))
    .max(20, tr(lang, "Nick: najwyżej 20 znaków."))
    .regex(/^[\p{L}\p{N} ._-]+$/u, tr(lang, "Nick: litery, cyfry, spacja, kropka, myślnik."));

/** Kontekst akcji: sesja, gracz i paczka gry tej sesji (światy, zadania, teksty). */
type Ctx = {
  session: GameSessionRow;
  player: GamePlayerRow;
  pack: PackMeta;
  /** Język gracza, jeśli gra ma przekład; inaczej polski. Zadania z `task()` są już w tym języku. */
  lang: Lang;
  tasks: Task[];
  task: (id: string) => Task | undefined;
};

/** Język gracza w tej grze: tylko z listy języków paczki. */
function langOf(pack: PackMeta, wanted: unknown): Lang {
  return isLang(wanted) && pack.languages.includes(wanted) ? wanted : "pl";
}

async function context(code: string): Promise<Ctx | null> {
  const parsed = codeSchema.safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session) return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  const pack = packMeta(session.game);
  const lang = langOf(pack, player.lang);
  return { session, player, pack, lang, tasks: tasksOf(pack.id), task: (id) => taskOf(pack.id, id, lang) };
}

/** Odpowiedzi tylko w trakcie gry: lobby, pauza i koniec blokują zapis. */
function blocked(session: GameSessionRow, lang: Lang): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return tr(lang, "Gra jeszcze się nie zaczęła. Czekamy na start prowadzącego.");
  if (status === "paused") return tr(lang, "Pauza. Ręce od klawiatury, słuchamy prowadzącego. ✋");
  if (status === "finished") return tr(lang, "Koniec gry! Zobacz wyniki.");
  return null;
}

/** Zadanie jest dostępne: główne w odblokowanym świecie albo rewanż przydzielony graczowi. */
function available(ctx: Ctx, task: Task, answers: Map<string, AnswerLite>): boolean {
  if (task.rematch) return answers.get(task.id)?.isRematch === true;
  const progress = worldProgress(ctx.tasks, answers);
  return progress.find((p) => p.world === task.world)?.unlocked ?? false;
}

const taskNumber = (ctx: Ctx, task: Task) => numberOf(ctx.tasks, task);

// ---- Dołączanie ------------------------------------------------------------------

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type NewTeam = { name: string; emoji?: string };

/**
 * Nowa drużyna założona przez studenta. Wiersz sesji jest zablokowany do końca transakcji, więc dwie osoby
 * zakładające drużynę naraz nie przekroczą limitu ani nie dostaną tej samej nazwy.
 */
async function createTeamTx(tx: Tx, session: GameSessionRow, input: NewTeam): Promise<{ team: GameTeamRow } | { error: string }> {
  await tx.select({ id: gameSessions.id }).from(gameSessions).where(eq(gameSessions.id, session.id)).for("update");
  const teams = await tx.select().from(gameTeams).where(eq(gameTeams.sessionId, session.id));
  if (session.teamMode !== "open") return { error: TEAM_MESSAGES.fixed };
  if (!canCreateTeam(session.teamMode, teams.length, session.maxTeams)) return { error: TEAM_MESSAGES.limit };
  const name = String(input?.name ?? "");
  const problem = teamNameProblem(name, teams.map((t) => t.name));
  if (problem) return { error: problem };
  const [team] = await tx
    .insert(gameTeams)
    .values({
      sessionId: session.id,
      name: normalizeTeamName(name),
      emoji: pickTeamEmoji(teams.map((t) => t.emoji), typeof input?.emoji === "string" ? input.emoji : undefined),
      position: Math.max(-1, ...teams.map((t) => t.position)) + 1,
      selfMade: true,
    })
    .returning();
  return { team };
}

/** Miejsce w drużynie (wiersz drużyny zablokowany): false, gdy komplet. */
async function hasRoom(tx: Tx, session: GameSessionRow, teamId: number, except?: number): Promise<boolean> {
  await tx.select({ id: gameTeams.id }).from(gameTeams).where(eq(gameTeams.id, teamId)).for("update");
  const [{ n }] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(gamePlayers)
    .where(and(eq(gamePlayers.teamId, teamId), eq(gamePlayers.kicked, false), except ? ne(gamePlayers.id, except) : undefined));
  return n < session.maxTeamSize;
}

/** Ta przeglądarka ma ciasteczko gracza wyrzuconego z tej gry. */
async function wasKicked(sessionId: number): Promise<boolean> {
  const id = /^(\d{1,9})\./.exec((await cookies()).get(PLAYER_COOKIE)?.value ?? "")?.[1];
  if (!id) return false;
  const [row] = await db
    .select({ id: gamePlayers.id })
    .from(gamePlayers)
    .where(and(eq(gamePlayers.id, Number(id)), eq(gamePlayers.sessionId, sessionId), eq(gamePlayers.kicked, true)));
  return !!row;
}

export async function joinGame(input: { code: string; nickname: string; emoji: string; teamId?: number; newTeam?: NewTeam; lang?: string }): Promise<Result<{ pin: string }>> {
  // Przed dołączeniem język z formularza (paczka zawęża go niżej, przy zapisie gracza).
  const lang: Lang = isLang(input.lang) ? input.lang : "pl";
  const code = codeSchema.safeParse(input.code);
  const nick = nicknameSchema(lang).safeParse(input.nickname);
  if (!code.success) return fail(tr(lang, "Kod gry to 4 litery."));
  if (!nick.success) return fail(nick.error.issues[0]?.message ?? tr(lang, "Zły nick."));
  if (isOffensive(nick.data)) return fail(tr(lang, "Wybierz inny nick."));
  const emoji = PLAYER_EMOJIS.includes(input.emoji) ? input.emoji : PLAYER_EMOJIS[0];

  // Cała sala ma zwykle jeden adres, więc limit jest wysoki: zatrzymuje skrypt, a nie 60 osób z literówkami.
  if (!takeAttempt(`gra-join:${clientKey(await headers())}`, 240, 60_000)) return fail(tr(lang, "Za dużo prób naraz. Odczekaj chwilę."));

  const session = await sessionByCode(code.data);
  if (!session) return fail(tr(lang, "Nie ma gry o takim kodzie."));
  if (clockOf(session).status === "finished") return fail(tr(lang, "Ta gra już się skończyła."));
  if (await wasKicked(session.id)) return fail(tr(lang, "Prowadzący usunął Cię z tej gry. Jeśli to pomyłka, poproś go o przywrócenie."));
  const creating = !!input.newTeam;
  const [chosen] = creating
    ? []
    : await db
        .select()
        .from(gameTeams)
        .where(and(eq(gameTeams.id, idOf(input.teamId)), eq(gameTeams.sessionId, session.id)));
  if (!creating && !chosen) return fail(tr(lang, "Wybierz drużynę."));

  const pin = newPin();
  const { token, tokenHash } = newPlayerSecret();
  try {
    const out = await db.transaction(async (tx) => {
      let team = chosen;
      if (creating) {
        const made = await createTeamTx(tx, session, input.newTeam!);
        if ("error" in made) return made;
        team = made.team;
      } else if (!(await hasRoom(tx, session, team.id))) {
        return { error: tr(lang, "{team} ma już komplet. Wybierz inną drużynę.", { team: team.name }) };
      }
      const [player] = await tx
        .insert(gamePlayers)
        .values({ sessionId: session.id, teamId: team.id, nickname: nick.data, emoji, tokenHash, pinHash: pinHash(session.id, nick.data, pin), lang: langOf(packMeta(session.game), input.lang) })
        .returning();
      return { player, team };
    });
    if ("error" in out) return fail(tr(lang, out.error));
    const { player, team } = out;
    await setPlayerCookie(player.id, token);
    await addEvent({
      sessionId: session.id,
      kind: creating ? "team" : "join",
      teamId: team.id,
      playerId: player.id,
      message: creating ? `${emoji} ${nick.data} zakłada drużynę ${team.emoji} ${team.name}` : `${emoji} ${nick.data} dołącza do drużyny ${team.emoji} ${team.name}`,
    });
    invalidateStandings(session.id);
    return { ok: true, pin };
  } catch {
    return fail(tr(lang, "Ten nick jest już zajęty. Jeśli to Ty, wróć do gry PIN-em."));
  }
}

/**
 * Zmiana drużyny w lobby (przed startem): do istniejącej albo do nowej. Drużyna założona przez studenta,
 * która zostaje pusta, znika (w lobby nie ma jeszcze odpowiedzi ani kart).
 */
export async function switchTeam(code: string, input: { teamId?: number; newTeam?: NewTeam }): Promise<Result<object>> {
  input = input ?? {};
  const ctx = await context(code);
  if (!ctx) return expired();
  const { session, player, lang } = ctx;
  if (clockOf(session).status !== "lobby") return fail(tr(lang, "Drużynę zmienisz tylko przed startem gry."));
  const creating = !!input.newTeam;
  const out = await db.transaction(async (tx) => {
    let team: GameTeamRow | undefined;
    if (creating) {
      const made = await createTeamTx(tx, session, input.newTeam!);
      if ("error" in made) return made;
      team = made.team;
    } else {
      [team] = await tx
        .select()
        .from(gameTeams)
        .where(and(eq(gameTeams.id, idOf(input.teamId)), eq(gameTeams.sessionId, session.id)));
      if (!team) return { error: tr(lang, "Wybierz drużynę.") };
      if (team.id === player.teamId) return { team };
      if (!(await hasRoom(tx, session, team.id, player.id))) return { error: tr(lang, "{team} ma już komplet. Wybierz inną drużynę.", { team: team.name }) };
    }
    await tx.update(gamePlayers).set({ teamId: team.id }).where(eq(gamePlayers.id, player.id));
    // Pusta drużyna studenta znika; drużyny prowadzącego zostają.
    await tx.execute(sql`DELETE FROM game_teams t WHERE t.id = ${player.teamId} AND t.self_made AND NOT EXISTS (SELECT 1 FROM game_players p WHERE p.team_id = t.id)`);
    return { team };
  });
  if ("error" in out) return fail(tr(lang, out.error));
  if (out.team.id !== player.teamId) {
    await addEvent({ sessionId: session.id, kind: "team", teamId: out.team.id, playerId: player.id, message: `${player.emoji} ${player.nickname} przechodzi do drużyny ${out.team.emoji} ${out.team.name}` });
    invalidateStandings(session.id);
  }
  return { ok: true };
}

export async function rejoinGame(input: { code: string; nickname: string; pin: string; lang?: string }): Promise<Result<object>> {
  const shown: Lang = isLang(input.lang) ? input.lang : "pl";
  const code = codeSchema.safeParse(input.code);
  if (!code.success) return fail(tr(shown, "Kod gry to 4 litery."));
  if (typeof input.nickname !== "string" || typeof input.pin !== "string") return fail(tr(shown, "Nick albo PIN się nie zgadza."));
  const nick = input.nickname.trim().slice(0, 20);
  if (!takeAttempt(`gra-pin:${code.data}:${nick.toLowerCase()}`, 5, 15 * 60_000)) return fail(tr(shown, "Za dużo prób PIN-u. Poproś prowadzącego o pomoc."));
  const session = await sessionByCode(code.data);
  if (!session) return fail(tr(shown, "Nie ma gry o takim kodzie."));
  const [player] = await db
    .select()
    .from(gamePlayers)
    .where(and(eq(gamePlayers.sessionId, session.id), sql`lower(${gamePlayers.nickname}) = ${nick.toLowerCase()}`));
  if (!player || player.kicked || !/^\d{4}$/.test(input.pin) || !pinMatches(player, input.pin)) return fail(tr(shown, "Nick albo PIN się nie zgadza."));
  const { token, tokenHash } = newPlayerSecret();
  const lang = input.lang === undefined ? player.lang : langOf(packMeta(session.game), input.lang);
  await db.update(gamePlayers).set({ tokenHash, lang }).where(eq(gamePlayers.id, player.id));
  await setPlayerCookie(player.id, token);
  return { ok: true };
}

/** Zmiana języka w trakcie gry (przełącznik PL/UA/RU). Następne zadania i komunikaty już w nowym języku. */
export async function setLanguage(code: string, lang: string): Promise<Result<{ lang: Lang }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const next = langOf(ctx.pack, lang);
  await db.update(gamePlayers).set({ lang: next }).where(eq(gamePlayers.id, ctx.player.id));
  return { ok: true, lang: next };
}

// ---- Mapa i zadania -----------------------------------------------------------------

export type MapWorld = WorldProgress & { concepts: { concept: string; mastery: Mastery | null }[] };

export async function getMap(code: string): Promise<Result<{ worlds: MapWorld[]; review: { concept: string; world: WorldId; deck: string; index: number }[] }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const tasks = ctx.tasks;
  const answers = await answersOf(ctx.player.id);
  const mastery = conceptMastery(tasks, answers);
  const worlds = worldProgress(tasks, answers).map((p) => {
    const concepts = [...new Set(mainTasks(tasks, p.world).flatMap((t) => t.concepts))];
    return { ...p, concepts: concepts.map((concept) => ({ concept, mastery: mastery.get(concept) ?? null })) };
  });
  // Lista do powtórki: czerwone pojęcia z linkiem do slajdu pierwszego zadania z tym pojęciem.
  const review = [...mastery.entries()]
    .filter(([, m]) => m === "red")
    .map(([concept]) => {
      const t = tasks.find((x) => x.concepts.includes(concept))!;
      return { concept, world: t.world, deck: t.slide.deck, index: t.slide.index };
    });
  return { ok: true, worlds, review };
}

export type TaskState = {
  task: PublicTask;
  number: string;
  isRematch: boolean;
  attempts: number;
  hints: string[];
  /** Ile podpowiedzi jeszcze jest (zadania z kodem). */
  hintsLeft: number;
  canGiveUp: boolean;
};

function stateOf(ctx: Ctx, task: Task, a: AnswerLite | undefined): TaskState {
  const attempts = a?.attempts ?? 0;
  const isCode = CODE_TYPES.has(task.type);
  const hints = isCode && "hints" in task ? task.hints.slice(0, a?.hintsUsed ?? 0) : [];
  return {
    task: publicTask(task),
    number: taskNumber(ctx, task),
    isRematch: a?.isRematch ?? false,
    attempts,
    hints,
    hintsLeft: isCode ? 2 - hints.length : 0,
    canGiveUp: canGiveUp(task, attempts),
  };
}

function canGiveUp(task: Task, attempts: number): boolean {
  if (SINGLE_SHOT.has(task.type) || task.type === "swipe") return false;
  return CODE_TYPES.has(task.type) ? attempts >= SOLUTION_AFTER_FAILS : attempts >= 2;
}

export async function nextTask(code: string, world: number): Promise<Result<{ state: TaskState | null }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const w = worldOf(ctx.pack, world);
  if (!w) return fail(tr(ctx.lang, "Nie ma takiego świata."));
  const answers = await answersOf(ctx.player.id);
  if (!worldProgress(ctx.tasks, answers).find((p) => p.world === w.id)?.unlocked) return fail(tr(ctx.lang, "Ten świat jest jeszcze zamknięty."));
  const id = nextTaskId(ctx.tasks, answers, w.id);
  if (!id) return { ok: true, state: null };
  return { ok: true, state: stateOf(ctx, ctx.task(id)!, answers.get(id)) };
}

// ---- Tryb przygodowy ---------------------------------------------------------------

export type AdventureState = {
  worlds: WorldProgress[];
  /** Status zadań, z którymi gracz już walczył (bez kluczy odpowiedzi). */
  statuses: Record<string, "open" | "solved" | "failed">;
  /** Rewanże („Zemsta Buga”): otwarte i czy już się odrodziły. */
  rematches: { taskId: string; world: WorldId; due: boolean }[];
  /** Zdobyte osiągnięcia (klucze). */
  achievements: string[];
};

export async function getAdventure(code: string): Promise<Result<AdventureState>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const tasks = ctx.tasks;
  const answers = await answersOf(ctx.player.id);
  const statuses: AdventureState["statuses"] = {};
  const rematches: AdventureState["rematches"] = [];
  for (const a of answers.values()) {
    const t = ctx.task(a.taskId);
    if (!t) continue;
    if (a.isRematch) {
      if (a.status === "open") rematches.push({ taskId: t.id, world: t.world, due: rematchDue(tasks, answers, t.world, a.dueAfter) });
    } else if (a.attempts > 0 || a.status !== "open") {
      statuses[t.id] = a.status;
    }
  }
  const achievements = await db
    .select({ kind: gameEventsTable.kind })
    .from(gameEventsTable)
    .where(and(eq(gameEventsTable.sessionId, ctx.session.id), eq(gameEventsTable.playerId, ctx.player.id), sql`${gameEventsTable.kind} like 'ach:%'`));
  return { ok: true, worlds: worldProgress(tasks, answers), statuses, rematches, achievements: achievements.map((a) => a.kind.slice(4)) };
}

/** Konkretne zadanie wybrane na mapie (potwór, Zemsta Buga), a nie następne z kolejki. */
export async function openTask(code: string, taskId: string): Promise<Result<{ state: TaskState }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const task = ctx.task(taskId);
  if (!task) return fail(tr(ctx.lang, "Ten potwór nie istnieje. Albo istnieje tylko w Ohio."));
  const answers = await answersOf(ctx.player.id);
  if (!available(ctx, task, answers)) return fail(tr(ctx.lang, "Ten region jest jeszcze zamknięty."));
  const a = answers.get(task.id);
  if (finished(a)) return fail(tr(ctx.lang, "Ten bug już pokonany. GG."));
  if (a?.isRematch && a.status === "open" && !rematchDue(ctx.tasks, answers, task.world, a.dueAfter)) return fail(tr(ctx.lang, "Zemsta Buga jeszcze się nie odrodziła."));
  return { ok: true, state: stateOf(ctx, task, a) };
}

export async function reportAchievement(code: string, key: string): Promise<Result<object>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  if (!isAchievement(key)) return fail(tr(ctx.lang, "Nie ma takiego osiągnięcia."));
  // Feed tylko w trakcie gry (nie w poczekalni ani po końcu).
  const status = clockOf(ctx.session).status;
  if (status === "lobby" || status === "finished") return { ok: true };
  if (!takeAttempt(`gra-ach:${ctx.player.id}`, 20, 60_000)) return fail(tr(ctx.lang, "Za dużo osiągnięć naraz. Szacun, ale zwolnij."));
  const kind = `ach:${key}`;
  const [exists] = await db
    .select({ id: gameEventsTable.id })
    .from(gameEventsTable)
    .where(and(eq(gameEventsTable.sessionId, ctx.session.id), eq(gameEventsTable.playerId, ctx.player.id), eq(gameEventsTable.kind, kind)));
  if (exists) return { ok: true };
  const a = ACHIEVEMENTS[key];
  await addEvent({
    sessionId: ctx.session.id,
    kind,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    message: `${a.emoji} ${ctx.player.emoji} ${ctx.player.nickname}: osiągnięcie „${a.title}”`,
  });
  return { ok: true };
}

// ---- Odpowiedź --------------------------------------------------------------------

type Finish = { correct: boolean; verdict: Verdict; solutionShown: boolean; chosen?: number | string; values?: string[]; code?: string };

/**
 * Zamyka zadanie: punkty, seria, rewanż, karta, zdarzenia do feedu. Wywoływane w transakcji
 * z zablokowanym wierszem odpowiedzi.
 */
async function finishTask(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  ctx: Ctx,
  task: Task,
  row: typeof gameAnswers.$inferSelect,
  attempts: number,
  f: Finish,
): Promise<Feedback> {
  const now = new Date();
  const [player] = await tx.select().from(gamePlayers).where(eq(gamePlayers.id, ctx.player.id)).for("update");
  const history = await tx
    .select({ status: gameAnswers.status, finishedAt: gameAnswers.finishedAt })
    .from(gameAnswers)
    .where(and(eq(gameAnswers.playerId, player.id), ne(gameAnswers.status, "open"), ne(gameAnswers.id, row.id)));
  const fraction = task.type === "swipe" ? f.verdict.fraction : undefined;
  const correct = countsAsCorrect(task, f.correct, fraction) && !f.solutionShown;
  const streak = correct ? currentStreak([...history.map((h) => ({ correct: h.status === "solved", finishedAt: h.finishedAt! })), { correct: true, finishedAt: now }]) : 0;
  const outcome = { correct: f.correct, attempts, hintsUsed: row.hintsUsed, solutionShown: f.solutionShown, isRematch: row.isRematch, fraction, streak, boost: player.boostPending };
  const points = computePoints(task, outcome);

  const [updated] = await tx
    .update(gameAnswers)
    .set({ status: correct ? "solved" : "failed", attempts, points, score: f.verdict.score ?? null, solutionShown: f.solutionShown, finishedAt: now, lastCode: f.code ?? row.lastCode })
    .where(eq(gameAnswers.id, row.id))
    .returning();
  if (player.boostPending) await tx.update(gamePlayers).set({ boostPending: false }).where(eq(gamePlayers.id, player.id));

  // Rewanż: po nieczystym zadaniu inne zadanie na to samo pojęcie, 2–3 ukończone zadania później.
  let rematchScheduled = false;
  const tasks = ctx.tasks;
  const all = await tx.select().from(gameAnswers).where(eq(gameAnswers.playerId, player.id));
  const answers = new Map(all.map((a) => [a.taskId, toAnswerLite(a)]));
  if (!answerClean(task, toAnswerLite(updated))) {
    const rematch = pickRematch(task, tasks, new Set(answers.keys()));
    if (rematch) {
      await tx
        .insert(gameAnswers)
        .values({ playerId: player.id, taskId: rematch.id, isRematch: true, dueAfter: rematchDueAfter(finishedInWorld(tasks, answers, task.world), task.id) })
        .onConflictDoNothing();
      rematchScheduled = true;
    }
  }

  const who = `${player.emoji} ${player.nickname}`;
  const events: { kind: string; message: string; teamOnly?: boolean }[] = [];
  let card: Feedback["card"] = null;
  if (correct && earnsCard(streak)) {
    events.push({ kind: "streak", message: `🔥 ${who}: ${streak} poprawnych z rzędu!` });
    if (ctx.session.cardsEnabled) {
      // Blokada drużyny: dwóch graczy z serią w tej samej chwili nie przekroczy limitu kart.
      await tx.select({ id: gameTeams.id }).from(gameTeams).where(eq(gameTeams.id, player.teamId)).for("update");
      const held = await tx
        .select({ id: gameCards.id })
        .from(gameCards)
        .where(and(eq(gameCards.teamId, player.teamId), isNull(gameCards.playedAt)));
      if (held.length < MAX_CARDS_HELD) {
        card = drawCard(Math.random());
        await tx.insert(gameCards).values({ teamId: player.teamId, kind: card, earnedBy: player.id });
        events.push({ kind: "card", message: `🃏 ${who} zdobywa dla drużyny kartę ${CARDS[card].emoji} ${CARDS[card].name}`, teamOnly: true });
      }
    }
  }
  // Boss: komunikat od razu po wygranej, niezależnie od kolejności zadań w świecie bossa (w grze SEO są tam też inne).
  if (task.boss && correct) events.push({ kind: "boss", message: ctx.pack.bossMessage.replace("{who}", who) });
  if (!task.rematch && finished(answers.get(task.id))) {
    const main = mainTasks(tasks, task.world);
    if (main.every((t) => finished(answers.get(t.id))) && !(task.boss && correct)) {
      const w = worldOf(ctx.pack, task.world);
      events.push(task.boss ? { kind: "world", message: `⚔️ ${who} kończy walkę z bossem.` } : { kind: "world", message: `${w?.emoji ?? "🗺️"} ${who} kończy świat „${w?.name ?? task.world}”` });
    }
  }
  for (const e of events) {
    await tx.insert(gameEventsTable).values({ sessionId: ctx.session.id, kind: e.kind, teamId: player.teamId, playerId: player.id, message: e.message, teamOnly: e.teamOnly ?? false });
  }

  return buildFeedback(task, f.verdict, {
    finished: true,
    attempts,
    points,
    streak,
    card,
    rematchScheduled,
    solutionShown: f.solutionShown,
    chosen: f.chosen,
    values: f.values,
    lang: ctx.lang,
  });
}

function chosenOf(p: AnswerPayload): number | string | undefined {
  if (p.kind === "choice") return p.choice;
  if (p.kind === "duel") return p.choice;
  if (p.kind === "number") return p.value;
  if (p.kind === "text") return p.text;
  return undefined;
}

async function lockedRow(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], playerId: number, taskId: string) {
  await tx.insert(gameAnswers).values({ playerId, taskId }).onConflictDoNothing();
  const [row] = await tx
    .select()
    .from(gameAnswers)
    .where(and(eq(gameAnswers.playerId, playerId), eq(gameAnswers.taskId, taskId)))
    .for("update");
  return row;
}

export async function submitAnswer(code: string, taskId: string, payload: unknown): Promise<Result<{ feedback: Feedback }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  if (!takeAttempt(`gra-answer:${ctx.player.id}`, 60, 60_000)) return fail(tr(ctx.lang, "Wolniej, speedrunnerze. 🐢 Odczekaj chwilę."));
  const task = ctx.task(taskId);
  const parsed = answerPayload.safeParse(payload);
  if (!task || !parsed.success) return fail(tr(ctx.lang, "Nie rozumiem tej odpowiedzi."));
  const answers = await answersOf(ctx.player.id);
  if (!available(ctx, task, answers)) return fail(tr(ctx.lang, "To zadanie nie jest teraz dostępne."));
  const p = fromPublic(task, parsed.data);
  if (!p) return fail(tr(ctx.lang, "Gra została właśnie zaktualizowana. Odśwież stronę i odpowiedz jeszcze raz (próba się nie liczy)."));

  const feedback = await db.transaction(async (tx) => {
    const row = await lockedRow(tx, ctx.player.id, task.id);
    if (row.status !== "open") return null;
    const verdict = judge(task, p);
    const attempts = row.attempts + 1;
    const done = verdict.correct || SINGLE_SHOT.has(task.type) || task.type === "swipe";
    const code = p.kind === "code" ? p.code : undefined;
    if (done) {
      return finishTask(tx, ctx, task, row, attempts, {
        correct: verdict.correct,
        verdict,
        solutionShown: false,
        chosen: chosenOf(p),
        values: p.kind === "values" ? p.values : undefined,
        code,
      });
    }
    await tx
      .update(gameAnswers)
      .set({ attempts, lastCode: code ?? row.lastCode })
      .where(eq(gameAnswers.id, row.id));
    return buildFeedback(task, verdict, { finished: false, attempts, points: 0, streak: 0, card: null, rematchScheduled: false, solutionShown: false, chosen: chosenOf(p), lang: ctx.lang });
  });
  if (!feedback) return fail(tr(ctx.lang, "To zadanie jest już zamknięte."));
  invalidateStandings(ctx.session.id);
  return { ok: true, feedback };
}

/** Poddaję się (zamknięte, od 2. próby) albo pokaż rozwiązanie (kod, od 5. nieudanego sprawdzenia): 0 pkt, wyjaśnienie, rewanż. */
export async function giveUp(code: string, taskId: string): Promise<Result<{ feedback: Feedback }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const task = ctx.task(taskId);
  if (!task) return fail(tr(ctx.lang, "Nie ma takiego zadania."));
  const answers = await answersOf(ctx.player.id);
  if (!available(ctx, task, answers)) return fail(tr(ctx.lang, "To zadanie nie jest teraz dostępne."));
  const feedback = await db.transaction(async (tx) => {
    const row = await lockedRow(tx, ctx.player.id, task.id);
    if (row.status !== "open" || !canGiveUp(task, row.attempts)) return null;
    return finishTask(tx, ctx, task, row, row.attempts, { correct: false, verdict: { correct: false }, solutionShown: CODE_TYPES.has(task.type) });
  });
  if (!feedback) return fail(tr(ctx.lang, "Jeszcze nie: najpierw spróbuj kilka razy."));
  invalidateStandings(ctx.session.id);
  return { ok: true, feedback };
}

export async function takeHint(code: string, taskId: string): Promise<Result<{ hints: string[]; hintsLeft: number }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const task = ctx.task(taskId);
  if (!task || !(task.type === "code" || task.type === "selector")) return fail(tr(ctx.lang, "To zadanie nie ma podpowiedzi."));
  const answers = await answersOf(ctx.player.id);
  if (!available(ctx, task, answers)) return fail(tr(ctx.lang, "To zadanie nie jest teraz dostępne."));
  const used = await db.transaction(async (tx) => {
    const row = await lockedRow(tx, ctx.player.id, task.id);
    if (row.status !== "open") return null;
    const next = Math.min(2, row.hintsUsed + 1);
    await tx.update(gameAnswers).set({ hintsUsed: next }).where(eq(gameAnswers.id, row.id));
    return next;
  });
  if (used === null) return fail(tr(ctx.lang, "To zadanie jest już zamknięte."));
  return { ok: true, hints: task.hints.slice(0, used), hintsLeft: 2 - used };
}

export async function skipTask(code: string, taskId: string): Promise<Result<object>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const task = ctx.task(taskId);
  if (!task || task.rematch) return fail(tr(ctx.lang, "Rewanżu nie można pominąć. 🔁"));
  if (!available(ctx, task, await answersOf(ctx.player.id))) return fail(tr(ctx.lang, "To zadanie nie jest teraz dostępne."));
  await db
    .insert(gameAnswers)
    .values({ playerId: ctx.player.id, taskId: task.id, skippedAt: new Date() })
    .onConflictDoUpdate({ target: [gameAnswers.playerId, gameAnswers.taskId], set: { skippedAt: new Date() }, where: eq(gameAnswers.status, "open") });
  return { ok: true };
}

export async function askTeam(code: string, taskId: string): Promise<Result<object>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  const task = ctx.task(taskId);
  if (!task) return fail(tr(ctx.lang, "Nie ma takiego zadania."));
  if (!takeAttempt(`gra-help:${ctx.player.id}`, 1, 45_000)) return fail(tr(ctx.lang, "Drużyna już wie. Daj im chwilę. 😉"));
  await addEvent({
    sessionId: ctx.session.id,
    kind: "help",
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    teamOnly: true,
    message: `🆘 ${ctx.player.emoji} ${ctx.player.nickname} prosi o pomoc: zadanie ${taskNumber(ctx, task)} (${task.concepts.join(", ")})`,
  });
  markHelp(ctx.session.id, ctx.player.id); // dymek 🆘 nad ludzikiem na mapie
  return { ok: true };
}

// ---- Karty chaosu -------------------------------------------------------------------

export async function playCard(code: string, cardId: number, targetTeamId?: number): Promise<Result<{ message: string }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const why = blocked(ctx.session, ctx.lang);
  if (why) return fail(why);
  if (!ctx.session.cardsEnabled) return fail(tr(ctx.lang, "Prowadzący wyłączył karty chaosu."));
  const now = new Date();
  const result = await db.transaction(async (tx): Promise<{ error: string } | { message: string }> => {
    const [card] = await tx
      .select()
      .from(gameCards)
      .where(and(eq(gameCards.id, idOf(cardId)), eq(gameCards.teamId, ctx.player.teamId), isNull(gameCards.playedAt)))
      .for("update");
    if (!card) return { error: tr(ctx.lang, "Tej karty już nie ma. Ktoś z drużyny był szybszy.") };
    const info = CARDS[card.kind];
    const [mine] = await tx.select().from(gameTeams).where(eq(gameTeams.id, ctx.player.teamId));
    const who = `${ctx.player.emoji} ${ctx.player.nickname}`;
    const played = { playedBy: ctx.player.id, playedAt: now };

    if (info.target === "self") {
      await tx.update(gameCards).set(played).where(eq(gameCards.id, card.id));
      await tx.update(gamePlayers).set({ boostPending: true }).where(eq(gamePlayers.id, ctx.player.id));
      await tx.insert(gameEventsTable).values({ sessionId: ctx.session.id, kind: "card", teamId: mine.id, playerId: ctx.player.id, message: `${info.emoji} ${who} gra ${info.name}: następne zadanie ×2`, teamOnly: true });
      return { message: tr(ctx.lang, "Następne ukończone zadanie liczy się podwójnie.") };
    }
    if (info.target === "own") {
      if (mine.shielded) return { error: tr(ctx.lang, "Drużyna już ma tarczę.") };
      await tx.update(gameCards).set({ ...played, targetTeamId: mine.id }).where(eq(gameCards.id, card.id));
      await tx.update(gameTeams).set({ shielded: true }).where(eq(gameTeams.id, mine.id));
      await tx.insert(gameEventsTable).values({ sessionId: ctx.session.id, kind: "card", teamId: mine.id, playerId: ctx.player.id, message: `🛡️ ${mine.emoji} ${mine.name} stawia tarczę \`display: none\`` });
      return { message: tr(ctx.lang, "Tarcza stoi. Następna karta na Waszą drużynę zniknie.") };
    }

    const [target] = await tx
      .select()
      .from(gameTeams)
      .where(and(eq(gameTeams.id, idOf(targetTeamId)), eq(gameTeams.sessionId, ctx.session.id)))
      .for("update");
    if (!target || target.id === mine.id) return { error: tr(ctx.lang, "Wybierz drużynę rywali.") };
    const wait = cooldownLeft(target.lastHitAt, now);
    if (wait > 0) return { error: tr(ctx.lang, "{team} ma jeszcze {wait} s ochrony. Wybierz inną drużynę albo poczekaj.", { team: target.name, wait }) };
    if (target.shielded) {
      await tx.update(gameCards).set({ ...played, targetTeamId: target.id, blocked: true }).where(eq(gameCards.id, card.id));
      await tx.update(gameTeams).set({ shielded: false, lastHitAt: now }).where(eq(gameTeams.id, target.id));
      await tx.insert(gameEventsTable).values({ sessionId: ctx.session.id, kind: "card", teamId: mine.id, playerId: ctx.player.id, message: `🛡️ Tarcza ${target.emoji} ${target.name} blokuje ${info.emoji} ${info.name} od ${mine.name}` });
      return { message: tr(ctx.lang, "Pudło! {team} miało tarczę.", { team: target.name }) };
    }
    await tx
      .update(gameCards)
      .set({ ...played, targetTeamId: target.id, effectUntil: new Date(now.getTime() + info.seconds * 1000) })
      .where(eq(gameCards.id, card.id));
    await tx.update(gameTeams).set({ lastHitAt: now }).where(eq(gameTeams.id, target.id));
    await tx.insert(gameEventsTable).values({ sessionId: ctx.session.id, kind: "card", teamId: mine.id, playerId: ctx.player.id, message: `${info.emoji} ${mine.emoji} ${mine.name} gra ${info.name} na ${target.emoji} ${target.name}` });
    return { message: tr(ctx.lang, "{card} poleciało do {team}. 😈", { card: tr(ctx.lang, info.name), team: target.name }) };
  });
  if ("error" in result) return fail(result.error);
  return { ok: true, message: result.message };
}

// ---- Czat ---------------------------------------------------------------------------

const chatInput = (lang: Lang) =>
  z.object({
    channel: z.enum(["team", "all"]),
    text: z
      .string()
      // Znak zerowy nie mieści się w kolumnie `text` Postgresa.
      .transform((v) => v.replace(/\u0000/g, "").trim())
      .pipe(z.string()
      .min(1, tr(lang, "Pusta wiadomość? Nawet NPC ma więcej do powiedzenia."))
      .max(200, tr(lang, "Najwyżej 200 znaków. To czat, nie wypracowanie."))),
  });

/** Wiadomość na czacie drużyny albo „Wszyscy”, po zabawnej cenzurze (lib/game/censor.ts). */
export async function sendMessage(code: string, channel: string, text: string): Promise<Result<{ id: number; text: string; censored: boolean }>> {
  const ctx = await context(code);
  if (!ctx) return expired();
  if (!ctx.session.chatEnabled) return fail(tr(ctx.lang, "Prowadzący wyłączył czat. 🤐"));
  if (ctx.player.muted) return fail(tr(ctx.lang, "Masz wyciszony czat. Porozmawiaj z prowadzącym. 🤐"));
  const parsed = chatInput(ctx.lang).safeParse({ channel, text });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? tr(ctx.lang, "Zła wiadomość."));
  if (!takeAttempt(`gra-chat:${ctx.player.id}`, 5, 15_000)) return fail(tr(ctx.lang, "Wolniej, bo klawiatura się przegrzeje. 🔥"));
  const clean = censor(parsed.data.text.replace(/\s+/g, " "), ctx.pack.censorTheme);
  const [row] = await db
    .insert(gameMessages)
    .values({
      sessionId: ctx.session.id,
      teamId: parsed.data.channel === "team" ? ctx.player.teamId : null,
      playerId: ctx.player.id,
      text: clean.text.slice(0, 400),
      censored: clean.censored,
    })
    .returning({ id: gameMessages.id });
  return { ok: true, id: row.id, text: clean.text, censored: clean.censored };
}
