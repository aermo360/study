"use server";

/**
 * Piaskownica prowadzącego: te same scenariusze i menedżery reklam co w grze, ale bez sesji, punktów i zapisu w bazie.
 * Stan konta trzyma przeglądarka; serwer tylko sprawdza, ocenia i liczy wyniki (scenariusze i ukryte cechy zostają tutaj).
 */
import { z } from "zod";
import type { OpenedScenario, PublishOutcome } from "@/app/gra/ads-actions";
import { requireGames } from "@/lib/auth-guard";
import { gradeFor, progressOf, stepsOf, validateFor } from "@/lib/ads/engine";
import { resultsView, clampRoundsDay, type ResultsView } from "@/lib/ads/results";
import { validDecision } from "@/lib/ads/rounds";
import { hashSeed } from "@/lib/ads/rng";
import { campaignSchema, decisionSchema } from "@/lib/ads/schema";
import { publicScenario, type Scenario } from "@/lib/ads/scenario-types";
import { scenarioFor } from "@/lib/ads/scenarios";
import type { Campaign } from "@/lib/ads/model";
import type { StepProgress } from "@/lib/ads/steps";
import { takeAttempt } from "@/lib/rate-limit";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

/** Piaskownica zawsze pokazuje pierwszy wariant scenariusza (ten sam, który widać w panelu). */
const VARIANT = 0;
const seedOf = (s: Scenario) => hashSeed(0, 0, s.id);

const stateSchema = z.object({
  draft: campaignSchema.nullable(),
  published: campaignSchema.nullable(),
  publishes: z.number().int().min(0).max(1000),
  decisions: z.array(decisionSchema).max(200),
  day: z.number().int().min(0).max(60).nullable(),
});

export type SandboxState = { draft: Campaign | null; published: Campaign | null; publishes: number; decisions: z.infer<typeof decisionSchema>[]; day: number | null };

/** Stan z przeglądarki pole po polu: jedno uszkodzone pole (np. szkic) nie kasuje publikacji ani decyzji. */
function lenientState(stored: unknown): SandboxState {
  const raw = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const pick = <K extends keyof SandboxState>(key: K, fallback: SandboxState[K]): SandboxState[K] => {
    const r = stateSchema.shape[key].safeParse(raw[key]);
    return r.success ? (r.data as SandboxState[K]) : fallback;
  };
  return { draft: pick("draft", null), published: pick("published", null), publishes: pick("publishes", 0), decisions: pick("decisions", []), day: pick("day", null) };
}

async function scenario(id: unknown): Promise<Scenario | null> {
  await requireGames();
  const parsed = z.string().max(80).safeParse(id);
  return parsed.success ? (scenarioFor(parsed.data, VARIANT) ?? null) : null;
}

const missing = () => fail("Nie ma takiego scenariusza.");
const limited = () => !takeAttempt("ads-sandbox", 300, 60_000);

/** Opublikowana wersja: w rundach kampania startuje już opublikowana (stan początkowy scenariusza). */
function publishedOf(s: Scenario, state: SandboxState): Campaign | null {
  return s.kind === "rounds" ? s.start : state.published;
}

function roundsView(s: Scenario, state: SandboxState): ResultsView {
  return resultsView(s, s.start, { seed: seedOf(s), grade: null, decisions: state.decisions, day: state.day ?? s.rounds!.firstDay });
}

export async function sandboxOpen(scenarioId: string, stored: unknown): Promise<Result<{ opened: OpenedScenario }>> {
  const s = await scenario(scenarioId);
  if (!s) return missing();
  const state = lenientState(stored);
  const published = publishedOf(s, state);
  const grade = published && s.kind !== "rounds" ? gradeFor(s, published, Math.max(1, state.publishes)) : null;
  return {
    ok: true,
    opened: {
      scenario: publicScenario(s),
      draft: state.draft ?? s.start,
      revision: 0,
      published: !!published,
      publishes: state.publishes,
      grade,
      results: !published ? null : s.kind === "rounds" ? roundsView(s, state) : resultsView(s, published, { seed: seedOf(s), grade }),
      pacing: "self",
      steps: stepsOf(s),
    },
  };
}

export async function sandboxPublish(scenarioId: string, draft: unknown, publishes: number): Promise<Result<{ outcome: PublishOutcome }>> {
  const s = await scenario(scenarioId);
  if (!s || s.kind === "rounds") return missing();
  if (limited()) return fail("Za dużo przeliczeń naraz. Odczekaj chwilę.");
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail("Nieprawidłowe dane kampanii.");
  const issues = validateFor(s, parsed.data);
  if (issues.some((i) => i.level === "error")) return { ok: true, outcome: { issues } };
  const count = Math.max(0, Math.min(1000, Math.trunc(Number(publishes) || 0))) + 1;
  const grade = gradeFor(s, parsed.data, count);
  return { ok: true, outcome: { grade, results: resultsView(s, parsed.data, { seed: seedOf(s), grade }), revision: 0, publishes: count } };
}

/** „Sprawdź postęp” w piaskownicy: stan kroków dla szkicu (jak w grze). */
export async function sandboxProgress(scenarioId: string, draft: unknown): Promise<Result<{ progress: StepProgress[] }>> {
  const s = await scenario(scenarioId);
  if (!s || s.kind === "rounds") return missing();
  if (limited()) return fail("Za dużo przeliczeń naraz. Odczekaj chwilę.");
  const parsed = campaignSchema.safeParse(draft);
  if (!parsed.success) return fail("Nieprawidłowe dane kampanii.");
  return { ok: true, progress: progressOf(s, parsed.data) };
}

/**
 * Rundy: wyniki dla podanych decyzji i dnia. Z `decision` najpierw ją sprawdza (jak w grze) i dokłada;
 * z `advance` przewija o krok rundy (tempo własne).
 */
export async function sandboxRounds(scenarioId: string, stored: unknown, action: { decision?: unknown; advance?: boolean } = {}): Promise<Result<{ results: ResultsView; state: SandboxState }>> {
  const s = await scenario(scenarioId);
  if (!s?.rounds) return missing();
  if (limited()) return fail("Za dużo przeliczeń naraz. Odczekaj chwilę.");
  const parsed = stateSchema.safeParse(stored);
  if (!parsed.success) return fail("Nieprawidłowy stan piaskownicy. Zacznij od nowa.");
  const state: SandboxState = { ...parsed.data, day: clampRoundsDay(s, parsed.data.day ?? s.rounds.firstDay) };
  if (action.decision !== undefined) {
    const d = decisionSchema.safeParse(action.decision);
    if (!d.success) return fail("Nieprawidłowa decyzja.");
    const why = validDecision(d.data, s.start, state.day!, s.rounds.lastDay);
    if (why) return fail(why);
    state.decisions = [...state.decisions, d.data];
  }
  if (action.advance) state.day = Math.min(s.rounds.lastDay, state.day! + s.rounds.step);
  return { ok: true, results: roundsView(s, state), state };
}

/** Wzorcowe rozwiązanie scenariusza (tylko dla prowadzącego: w grze nigdy nie trafia do przeglądarki). */
export async function sandboxReference(scenarioId: string): Promise<Result<{ draft: Campaign }>> {
  const s = await scenario(scenarioId);
  if (!s || s.kind === "rounds") return missing();
  return { ok: true, draft: s.reference };
}
