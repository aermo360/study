"use server";

/**
 * Akcje ucznia w symulatorze kampanii (paczka „ads”). Tylko po polsku, bez funkcji tłumaczącej: symulator nie ma przekładów,
 * a test i18n gry wymaga przekładów UA/RU dla tłumaczonych literałów w app/gra (dlatego to osobny plik z własnymi komunikatami).
 */
import { z } from "zod";
import { CODE_RE } from "@/lib/game/clock";
import { addEvent, clockOf, currentPlayer, sessionByCode, type GamePlayerRow, type GameSessionRow } from "@/lib/game/data";
import { applyAll } from "@/lib/ads/draft";
import * as data from "@/lib/ads/data";
import { gradeFor, policyFor, roundsFor, simulateFor, validateFor } from "@/lib/ads/engine";
import type { Campaign, Decision, Grade, Issue } from "@/lib/ads/model";
import type { PolicyFinding } from "@/lib/ads/policy";
import { validDecision } from "@/lib/ads/rounds";
import { campaignSchema, decisionSchema } from "@/lib/ads/schema";
import { publicScenario, type PublicScenario, type Scenario } from "@/lib/ads/scenario-types";
import { SCENARIO_LIST, scenarioFor, type ScenarioSummary } from "@/lib/ads/scenarios";
import type { SimResult } from "@/lib/ads/simulate";
import { hashSeed } from "@/lib/ads/rng";
import { takeAttempt } from "@/lib/rate-limit";

export type Result<T> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

/** Ile dni symulujemy po publikacji w briefie i „napraw konto”. */
const BRIEF_DAYS = 7;

type Ctx = { session: GameSessionRow; player: GamePlayerRow; config: data.AdConfigRow };

async function adsContext(code: string): Promise<Ctx | null> {
  const parsed = z.string().trim().toUpperCase().regex(CODE_RE).safeParse(code);
  if (!parsed.success) return null;
  const session = await sessionByCode(parsed.data);
  if (!session || session.game !== "ads") return null;
  const player = await currentPlayer(session.id);
  if (!player) return null;
  return { session, player, config: await data.configOf(session.id) };
}

function blocked(session: GameSessionRow): string | null {
  const { status } = clockOf(session);
  if (status === "lobby") return "Zajęcia jeszcze się nie zaczęły. Poczekaj na start prowadzącego.";
  if (status === "paused") return "Pauza: słuchamy prowadzącego.";
  if (status === "finished") return "Czas minął. Wyniki zostały zapisane.";
  return null;
}

const expired = () => fail("Sesja wygasła. Dołącz ponownie kodem i PIN-em.");

/** Wariant scenariusza zależy od gracza (inny budżet, inne miasto), żeby nie przepisywać od sąsiada. */
function scenarioOf(ctx: Ctx, id: string): Scenario | null {
  if (!ctx.config.scenarios.includes(id)) return null;
  return scenarioFor(id, ctx.player.id) ?? null;
}

const simSeed = (ctx: Ctx, scenarioId: string) => hashSeed(ctx.session.id, ctx.player.id, scenarioId);

/** Dzień rund: przy tempie prowadzącego wspólny dla sesji, przy tempie własnym zapisany w kampanii. */
function roundsDay(s: Scenario, ctx: Ctx, row: data.AdCampaignRow): number {
  const r = s.rounds!;
  const raw = ctx.config.pacing === "lecturer" ? ctx.config.simDay : row.day;
  return Math.min(r.lastDay, Math.max(r.firstDay, raw));
}

// ── Typy dla klienta ────────────────────────────────────────────────────────────

export type ScenarioCard = ScenarioSummary & { state: "new" | "draft" | "published"; pct: number | null; points: number | null; publishes: number };

export type AdsHome = { nickname: string; emoji: string; status: string; pacing: "self" | "lecturer"; rev: number; scenarios: ScenarioCard[] };

export type ResultsView = {
  sim: SimResult;
  /** Ostatni pokazany dzień i (w rundach) ostatni dzień kampanii. */
  day: number;
  lastDay: number;
  /** Kampania po decyzjach do dziś (aktualne budżety i statusy). */
  current: Campaign;
  decisions: Decision[];
  policy: Record<string, PolicyFinding[]>;
  grade: Grade | null;
  final: boolean;
  /** Po zakończeniu rund: punkty odniesienia. */
  passiveProfit: number | null;
  oracleProfit: number | null;
  lessons: string[];
};

export type OpenedScenario = {
  scenario: PublicScenario;
  draft: Campaign;
  revision: number;
  published: boolean;
  publishes: number;
  grade: Grade | null;
  results: ResultsView | null;
  pacing: "self" | "lecturer";
};

// ── Odczyty ─────────────────────────────────────────────────────────────────────

export async function adsHome(code: string): Promise<Result<{ home: AdsHome }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const rows = await data.campaignsOfPlayer(ctx.player.id);
  const scenarios: ScenarioCard[] = ctx.config.scenarios.flatMap((id) => {
    const summary = SCENARIO_LIST.find((s) => s.id === id);
    if (!summary) return [];
    const row = rows.find((r) => r.scenarioId === id);
    const state = !row ? "new" : row.published && (summary.kind === "rounds" ? row.grade : true) ? "published" : "draft";
    return [{ ...summary, state, pct: row?.grade?.pct ?? null, points: row?.grade?.points ?? null, publishes: row?.publishes ?? 0 }];
  });
  return {
    ok: true,
    home: { nickname: ctx.player.nickname, emoji: ctx.player.emoji, status: clockOf(ctx.session).status, pacing: ctx.config.pacing === "self" ? "self" : "lecturer", rev: ctx.config.rev, scenarios },
  };
}

export async function openScenario(code: string, scenarioId: string): Promise<Result<{ opened: OpenedScenario }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Ten scenariusz nie jest dostępny w tej sesji.");
  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  const draft = data.parseCampaign(row.draft) ?? s.start;
  return {
    ok: true,
    opened: {
      scenario: publicScenario(s),
      draft,
      revision: row.revision,
      published: !!row.published,
      publishes: row.publishes,
      grade: row.grade ?? null,
      results: row.published ? await resultsOf(ctx, s, row) : null,
      pacing: ctx.config.pacing === "self" ? "self" : "lecturer",
    },
  };
}

async function resultsOf(ctx: Ctx, s: Scenario, row: data.AdCampaignRow): Promise<ResultsView | null> {
  const published = data.parseCampaign(row.published);
  if (!published) return null;
  const policy = policyFor(s, published);
  if (s.kind !== "rounds" || !s.rounds) {
    return {
      sim: simulateFor(s, published, simSeed(ctx, s.id), BRIEF_DAYS),
      day: BRIEF_DAYS,
      lastDay: BRIEF_DAYS,
      current: published,
      decisions: [],
      policy,
      grade: row.grade ?? null,
      final: true,
      passiveProfit: null,
      oracleProfit: null,
      lessons: [],
    };
  }
  const day = roundsDay(s, ctx, row);
  const decisions = await data.decisionsOf(row.id);
  const r = roundsFor(s, published, decisions, day, simSeed(ctx, s.id));
  const final = day >= s.rounds.lastDay;
  if (final && (!row.grade || row.grade.pct !== r.grade.pct)) {
    await data.setGrade(row.id, r.grade);
    await data.recordPoints(ctx.session.id, ctx.player.id, s.id, r.grade, 1);
  }
  return {
    sim: r.result,
    day,
    lastDay: s.rounds.lastDay,
    current: applyAll(published, decisions, day + 1),
    decisions,
    policy,
    grade: final ? r.grade : null,
    final,
    passiveProfit: final ? r.passiveProfit : null,
    oracleProfit: final ? r.oracleProfit : null,
    lessons: final ? s.rounds.lessons : [],
  };
}

// ── Zapisy ──────────────────────────────────────────────────────────────────────

export async function saveDraft(code: string, scenarioId: string, revision: number, draft: unknown): Promise<Result<{ revision: number }> | { ok: false; error: string; conflict: true; revision: number; draft: Campaign }> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  if (!takeAttempt(`ads-save:${ctx.player.id}`, 90, 60_000)) return fail("Za dużo zapisów naraz. Odczekaj chwilę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s) return fail("Ten scenariusz nie jest dostępny w tej sesji.");
  if (s.kind === "rounds") return fail("W rundach nie edytujesz kampanii: podejmujesz decyzje.");
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail("Nie udało się zapisać: nieprawidłowe dane kampanii.");
  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  const next = await data.saveDraft(row.id, revision, parsed.data);
  if (next === null) {
    const fresh = (await data.campaignOf(ctx.player.id, s.id))!;
    return { ok: false, error: "Kampania została zmieniona w innej karcie. Wczytano najnowszą wersję.", conflict: true, revision: fresh.revision, draft: data.parseCampaign(fresh.draft) ?? s.start };
  }
  return { ok: true, revision: next };
}

export type PublishOutcome = { issues: Issue[] } | { grade: Grade; results: ResultsView; revision: number; publishes: number };

export async function publishCampaign(code: string, scenarioId: string, draft: unknown): Promise<Result<{ outcome: PublishOutcome }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`ads-publish:${ctx.player.id}`, 6, 60_000)) return fail("Za dużo publikacji naraz. Odczekaj minutę.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s || s.kind === "rounds") return fail("Tego scenariusza nie publikujesz.");
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail("Nieprawidłowe dane kampanii.");
  const issues = validateFor(s, parsed.data);
  if (issues.some((i) => i.level === "error")) return { ok: true, outcome: { issues } };

  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  const grade = gradeFor(s, parsed.data, row.publishes + 1);
  const saved = await data.publish(row.id, parsed.data, grade);
  await data.recordPoints(ctx.session.id, ctx.player.id, s.id, grade, saved.publishes);
  await addEvent({
    sessionId: ctx.session.id,
    teamId: ctx.player.teamId,
    playerId: ctx.player.id,
    kind: "ads:publish",
    message: `📣 ${ctx.player.emoji} ${ctx.player.nickname} opublikował(a) kampanię „${s.title}”.`,
  });
  const results = (await resultsOf(ctx, s, saved))!;
  return { ok: true, outcome: { grade, results, revision: saved.revision, publishes: saved.publishes } };
}

export async function resetScenario(code: string, scenarioId: string): Promise<Result<{ draft: Campaign; revision: number }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const s = scenarioOf(ctx, scenarioId);
  if (!s || s.kind === "rounds") return fail("Tego scenariusza nie da się zacząć od nowa.");
  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  await data.resetCampaign(row.id, s.start);
  return { ok: true, draft: s.start, revision: row.revision + 1 };
}

export async function decide(code: string, scenarioId: string, decision: unknown): Promise<Result<{ results: ResultsView }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  if (!takeAttempt(`ads-decide:${ctx.player.id}`, 40, 60_000)) return fail("Za dużo decyzji naraz.");
  const s = scenarioOf(ctx, scenarioId);
  if (!s?.rounds) return fail("Decyzje podejmujesz tylko w rundach optymalizacji.");
  const parsed = decisionSchema.safeParse(decision);
  if (!parsed.success) return fail("Nieprawidłowa decyzja.");
  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  const published = data.parseCampaign(row.published) ?? s.start;
  const day = roundsDay(s, ctx, row);
  const why = validDecision(parsed.data, published, day, s.rounds.lastDay);
  if (why) return fail(why);
  await data.addDecision(row.id, parsed.data);
  return { ok: true, results: (await resultsOf(ctx, s, row))! };
}

/** Tempo własne: przejdź do kolejnej rundy (+step dni). */
export async function nextRound(code: string, scenarioId: string): Promise<Result<{ results: ResultsView }>> {
  const ctx = await adsContext(code);
  if (!ctx) return expired();
  const stop = blocked(ctx.session);
  if (stop) return fail(stop);
  const s = scenarioOf(ctx, scenarioId);
  if (!s?.rounds) return fail("To nie są rundy optymalizacji.");
  if (ctx.config.pacing !== "self") return fail("Kolejne dni przewija prowadzący.");
  const row = await data.ensureCampaign(ctx.session.id, ctx.player.id, s);
  const day = Math.min(s.rounds.lastDay, roundsDay(s, ctx, row) + s.rounds.step);
  await data.setDay(row.id, day);
  return { ok: true, results: (await resultsOf(ctx, s, { ...row, day }))! };
}
