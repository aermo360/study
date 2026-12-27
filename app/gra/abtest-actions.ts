"use server";

/**
 * Akcje ucznia w „Wyścigu wariantów” (paczka „abtest”). Prawda rundy i ocena są tylko tu, na serwerze:
 * przeglądarka dostaje rundę bez prawdy i liczniki z symulacji do bieżącego dnia testu. Tylko po polsku.
 */
import { z } from "zod";
import * as data from "@/lib/abtest/data";
import { gradePlay, playData, playSeed, shownRound } from "@/lib/abtest/engine";
import type { ChartData, PlayState, RaceData, Round, RoundResult } from "@/lib/abtest/model";
import { roundById } from "@/lib/abtest/rounds";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.AbConfigRow };

export type AbRoundSummary = { id: string; n: number; title: string; lesson: string; kind: Round["kind"]; open: boolean; status: "new" | "playing" | "done"; points: number | null; max: number | null };
export type AbHome = { nickname: string; emoji: string; status: string; rev: number; total: number; rounds: AbRoundSummary[] };
export type AbOpened = { round: Round; state: PlayState; data: RaceData | ChartData | null };

async function context(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "abtest") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.abConfigOf(session.id) };
}

function blocked(session: GameSessionRow): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.";
  if (status === "paused") return "Pauza: słuchamy prowadzącego.";
  if (status === "finished") return "Prowadzący zakończył grę. Wyniki zostały zapisane.";
  return null;
}

const expired = () => fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.");
const locked = () => fail("Ta runda jeszcze nie jest otwarta. Prowadzący otworzy ją za chwilę.");
const busy = () => fail("Za szybko. Odczekaj chwilę.");

function roundOf(ctx: Ctx, id: unknown): Round | null {
  if (typeof id !== "string" || !data.openRounds(ctx.config).includes(id)) return null;
  return roundById(id) ?? null;
}

function view(ctx: Ctx, round: Round, state: PlayState): AbOpened {
  const seed = playSeed(ctx.session.id, ctx.player.id, round.id);
  // Dane widać dopiero po typie „na oko”, żeby typ nie był podglądaniem.
  const visible = state.prediction !== null;
  return { round: shownRound(round, state), state, data: visible ? playData(round, seed, state.day) : null };
}

export async function abHome(code: string): Promise<{ ok: true; home: AbHome } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const rows = await data.playsOfPlayer(ctx.player.id);
  const open = new Set(data.openRounds(ctx.config));
  const rounds: AbRoundSummary[] = ctx.config.rounds.flatMap((id) => {
    const r = roundById(id);
    if (!r) return [];
    const row = rows.find((x) => x.roundId === id) ?? null;
    const st = row ? data.stateOf(row) : null;
    const result = st?.result ?? null;
    return [{ id, n: r.n, title: r.title, lesson: result ? r.lesson : "", kind: r.kind, open: open.has(id), status: result ? "done" : row ? "playing" : "new", points: result?.points ?? null, max: result?.max ?? null }];
  });
  const total = rounds.reduce((s, r) => s + (r.points ?? 0), 0);
  return { ok: true, home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, rev: ctx.config.rev, total, rounds } };
}

export async function abOpen(code: string, roundId: string): Promise<{ ok: true; opened: AbOpened } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  const row = await data.playOf(ctx.player.id, round.id);
  return { ok: true, opened: view(ctx, round, data.stateOf(row)) };
}

/** Typ przed obejrzeniem danych (raz). Wyścig startuje od pierwszego dnia. */
export async function abPredict(code: string, roundId: string, prediction: string): Promise<{ ok: true; opened: AbOpened } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  if (!round.predictions.some((p) => p.id === prediction)) return fail("Nieznany typ.");
  if (!takeAttempt(`ab:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (current.prediction !== null) return { ok: true, opened: view(ctx, round, current) };
  const state: PlayState = { ...current, prediction, day: round.kind === "race" ? 1 : 0 };
  const saved = row ? await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, { day: current.day }) : await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, null);
  const fresh = saved ? state : data.stateOf(await data.playOf(ctx.player.id, round.id));
  return { ok: true, opened: view(ctx, round, fresh) };
}

/** Kolejne dni testu (1 albo 7 naraz), aż do końca budżetu rundy. */
export async function abAdvance(code: string, roundId: string, days: number): Promise<{ ok: true; opened: AbOpened } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round || round.kind !== "race") return locked();
  const step = z.number().int().min(1).max(7).safeParse(days);
  if (!step.success) return fail("Zła liczba dni.");
  if (!takeAttempt(`ab:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (!row || current.prediction === null) return fail("Najpierw wytypuj zwycięzcę.");
  if (current.result) return { ok: true, opened: view(ctx, round, current) };
  const day = Math.min(round.maxDays, current.day + step.data);
  const state: PlayState = { ...current, day };
  const saved = await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, { day: current.day });
  const fresh = saved ? state : data.stateOf(await data.playOf(ctx.player.id, round.id));
  return { ok: true, opened: view(ctx, round, fresh) };
}

const answersSchema = z.record(z.string().max(20), z.number().finite().nullable()).refine((o) => Object.keys(o).length <= 6);

/** Zatrzymanie testu i decyzja z odpowiedziami: ocena, punkty do rankingu, wpis w dzienniku gry. */
export async function abDecide(
  code: string,
  roundId: string,
  decision: string,
  answers: Record<string, number | null>,
  day: number,
): Promise<{ ok: true; opened: AbOpened; result: RoundResult } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  if (!round.decisions.some((d) => d.id === decision)) return fail("Wybierz decyzję.");
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success) return fail("Złe odpowiedzi.");
  if (!takeAttempt(`ab:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (!row || current.prediction === null) return fail("Najpierw wytypuj zwycięzcę.");
  if (current.result) return { ok: true, opened: view(ctx, round, current), result: current.result };
  // Druga karta mogła przesunąć test dalej: gracz decyduje tylko o danych, które widzi.
  if (day !== current.day) return fail("W innej karcie test poszedł dalej. Odśwież stronę, zobacz nowe dane i zdecyduj jeszcze raz.");
  const known = new Set(round.questions.map((q) => q.id));
  const clean = Object.fromEntries(Object.entries(parsed.data).filter(([k]) => known.has(k)));
  const draft: PlayState = { ...current, stopped: true, decision, answers: clean };
  const result = gradePlay(round, draft, playSeed(ctx.session.id, ctx.player.id, round.id));
  const state = { ...draft, result, afterReveal: await data.wasRevealed(ctx.session.id, round.id) };
  const saved = await data.finishPlay(ctx.session.id, ctx.player.id, round.id, state, { day: current.day });
  if (!saved) return fail("Runda zmieniła się w innej karcie. Odśwież stronę.");
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "ab:decide",
    message: `🏁 ${ctx.player.emoji} ${ctx.player.nickname} zakończył(a) rundę „${round.title}”${round.kind === "race" ? ` po ${current.day} ${current.day === 1 ? "dniu" : "dniach"}` : ""}.`,
  });
  return { ok: true, opened: view(ctx, round, state), result };
}
