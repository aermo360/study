"use server";

/**
 * Akcje ucznia w „Detektywie z mapą cieplną” (paczka „clarity”). Klucz rundy i ocena są tylko tu, na serwerze:
 * przeglądarka dostaje rundę z dowodami (z szumem gracza) bez odpowiedzi. Kroki: diagnoza → hipoteza → zmiana (ocena i test A/B). Tylko po polsku.
 */
import { z } from "zod";
import * as data from "@/lib/clarity/data";
import { gradePlay, playRound, playSeed } from "@/lib/clarity/engine";
import { EVIDENCE_TABS, type PlayState, type Round, type RoundResult } from "@/lib/clarity/model";
import { roundById } from "@/lib/clarity/rounds";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { takeAttempt } from "@/lib/rate-limit";

const fail = (error: string) => ({ ok: false as const, error });

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.ClarityConfigRow };

export type ClRoundSummary = { id: string; n: number; title: string; lesson: string; page: string; open: boolean; status: "new" | "playing" | "done"; points: number | null; max: number | null };
export type ClHome = { nickname: string; emoji: string; status: string; rev: number; total: number; rounds: ClRoundSummary[] };
export type ClOpened = { round: Round; state: PlayState };
type Res = { ok: true; opened: ClOpened } | { ok: false; error: string };

async function context(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "clarity") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.clarityConfigOf(session.id) };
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

function view(ctx: Ctx, round: Round, state: PlayState): ClOpened {
  const shown = playRound(round, playSeed(ctx.session.id, ctx.player.id, round.id));
  // „Czego uczy runda” zdradza odpowiedź: uczeń zobaczy to dopiero po rundzie.
  return { round: state.result ? shown : { ...shown, lesson: "" }, state };
}

export async function clHome(code: string): Promise<{ ok: true; home: ClHome } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const rows = await data.playsOfPlayer(ctx.player.id);
  const open = new Set(data.openRounds(ctx.config));
  const rounds: ClRoundSummary[] = ctx.config.rounds.flatMap((id) => {
    const r = roundById(id);
    if (!r) return [];
    const row = rows.find((x) => x.roundId === id) ?? null;
    const result = row ? data.stateOf(row).result : null;
    return [{ id, n: r.n, title: r.title, lesson: result ? r.lesson : "", page: r.page.title, open: open.has(id), status: result ? "done" : row ? "playing" : "new", points: result?.points ?? null, max: result?.max ?? null }];
  });
  const total = rounds.reduce((s, r) => s + (r.points ?? 0), 0);
  return { ok: true, home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, rev: ctx.config.rev, total, rounds } };
}

export async function clOpen(code: string, roundId: string): Promise<Res> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  const row = await data.playOf(ctx.player.id, round.id);
  return { ok: true, opened: view(ctx, round, data.stateOf(row)) };
}

const seenSchema = z.array(z.enum(EVIDENCE_TABS)).max(EVIDENCE_TABS.length);

/** Krok 1: diagnoza (element i sygnał) oraz zakładki dowodów obejrzane przed nią. Raz. */
export async function clDiagnose(code: string, roundId: string, element: string, signal: string, seen: string[]): Promise<Res> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  if (!round.suspects.some((o) => o.id === element)) return fail("Wskaż element.");
  if (!round.signals.some((o) => o.id === signal)) return fail("Wybierz sygnał.");
  const seenOk = seenSchema.safeParse([...new Set(seen)]);
  if (!seenOk.success) return fail("Złe dane.");
  if (!takeAttempt(`cl:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (current.step > 0) return { ok: true, opened: view(ctx, round, current) };
  const state: PlayState = { ...current, step: 1, element, signal, seen: seenOk.data };
  const saved = row ? await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, { step: 0 }) : await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, null);
  const fresh = saved ? state : data.stateOf(await data.playOf(ctx.player.id, round.id));
  return { ok: true, opened: view(ctx, round, fresh) };
}

/** Krok 2: hipoteza. */
export async function clHypothesis(code: string, roundId: string, hypothesis: string): Promise<Res> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  if (!round.hypotheses.some((o) => o.id === hypothesis)) return fail("Wybierz hipotezę.");
  if (!takeAttempt(`cl:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (!row || current.step < 1) return fail("Najpierw postaw diagnozę.");
  if (current.step > 1) return { ok: true, opened: view(ctx, round, current) };
  const state: PlayState = { ...current, step: 2, hypothesis };
  const saved = await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, { step: 1 });
  const fresh = saved ? state : data.stateOf(await data.playOf(ctx.player.id, round.id));
  return { ok: true, opened: view(ctx, round, fresh) };
}

/** Krok 3: zmiana do testu. Ocena całej rundy, test A/B, punkty do rankingu, wpis w dzienniku gry. */
export async function clChange(code: string, roundId: string, change: string): Promise<{ ok: true; opened: ClOpened; result: RoundResult } | { ok: false; error: string }> {
  const ctx = await context(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const round = roundOf(ctx, roundId);
  if (!round) return locked();
  if (!round.changes.some((o) => o.id === change)) return fail("Wybierz zmianę do testu.");
  if (!takeAttempt(`cl:${ctx.player.id}`, 120, 60_000)) return busy();
  const row = await data.playOf(ctx.player.id, round.id);
  const current = data.stateOf(row);
  if (!row || current.step < 2) return fail("Najpierw wybierz hipotezę.");
  if (current.result) return { ok: true, opened: view(ctx, round, current), result: current.result };
  const draft: PlayState = { ...current, step: 3, change };
  const result = gradePlay(round, draft, playSeed(ctx.session.id, ctx.player.id, round.id));
  const state: PlayState = { ...draft, result };
  const saved = await data.savePlay(ctx.session.id, ctx.player.id, round.id, state, { step: 2 });
  if (!saved) return fail("Runda zmieniła się w innej karcie. Odśwież stronę.");
  await data.recordClarityPoints(ctx.session.id, ctx.player.id, round.id, result);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "cl:done",
    message: `🔎 ${ctx.player.emoji} ${ctx.player.nickname} rozwiązał(a) sprawę „${round.title}”.`,
  });
  return { ok: true, opened: view(ctx, round, state), result };
}
