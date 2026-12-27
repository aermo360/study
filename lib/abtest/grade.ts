/**
 * Ocena rundy „Wyścigu wariantów” (tylko serwer: zna prawdę).
 * Wyścig: typ 10 + decyzja 50 + pytania 25 + oszczędność 15 (bez pytań decyzja 75).
 * Wykres: typ 10 + decyzja 40 + pytania 50.
 * Trafny „zwycięzca” wybrany przy szansie poniżej 95% dostaje połowę punktów za decyzję: trafił, ale dane tego nie pokazywały.
 * Zatrzymanie przed minimalną długością testu (minDays): połowa za decyzję i nic za oszczędność.
 */
import type { ChartData, ChartRound, ChartTruth, PlayState, RaceData, RaceRound, RaceTruth, RoundResult, ScoreLine } from "./model";
import { TRUTH_LINE } from "./rounds";
import { chanceBetter, cumulative } from "./stats";
import { plural } from "./text";

export const NEEDED = 0.95;

function within(given: number | null | undefined, key: number, tol: number, rel?: boolean): boolean {
  if (given === null || given === undefined || !Number.isFinite(given)) return false;
  const limit = rel ? Math.abs(key) * tol : tol;
  return Math.abs(given - key) <= limit + 1e-9;
}

function answerLines(round: RaceRound | ChartRound, truth: RaceTruth | ChartTruth, data: RaceData | ChartData, answers: PlayState["answers"], total: number) {
  const key: Record<string, number> = {};
  const lines: ScoreLine[] = [];
  const each = round.questions.length ? total / round.questions.length : 0;
  for (const q of round.questions) {
    const k = truth.answers[q.id] as { value: (d: RaceData | ChartData) => number; tol: number; rel?: boolean };
    const value = Math.round(k.value(data) * 100) / 100;
    key[q.id] = value;
    const ok = within(answers[q.id], value, k.tol, k.rel);
    lines.push({ id: `q:${q.id}`, label: q.label, earned: ok ? Math.round(each) : 0, max: Math.round(each), note: ok ? undefined : `Poprawnie: ${value.toLocaleString("pl-PL")} ${q.unit}`.trim() });
  }
  return { key, lines };
}

/** Najniższa szansa z warunków pewności w chwili zatrzymania (null, gdy decyzja nie wymaga pewności). */
export function confidenceAt(round: RaceRound, truth: RaceTruth, data: RaceData): number | null {
  if (!truth.confidence?.length) return null;
  const day = data.days.length;
  const visits = round.top === "visits";
  let min = 1;
  for (const c of truth.confidence) {
    const p = chanceBetter(cumulative(data, c.worse, day, c.segment), cumulative(data, c.better, day, c.segment), round.primary, visits);
    min = Math.min(min, p ?? 0);
  }
  return min;
}

export function gradeRace(round: RaceRound, truth: RaceTruth, state: PlayState, data: RaceData): RoundResult {
  const hasQ = round.questions.length > 0;
  const decisionMax = hasQ ? 50 : 75;
  const lines: ScoreLine[] = [];
  const correctPrediction = state.prediction === truth.prediction;
  lines.push({ id: "prediction", label: "Typ przed testem", earned: correctPrediction ? 10 : 0, max: 10 });

  const u = truth.unclear;
  const unclear =
    !!u &&
    state.decision === u.decision &&
    (chanceBetter(cumulative(data, u.worse, data.days.length, null), cumulative(data, u.better, data.days.length, null), round.primary, round.top === "visits") ?? 0) < NEEDED;
  const correctDecision = state.decision === truth.decision || unclear;
  const confidence = correctDecision ? confidenceAt(round, truth, data) : null;
  let decision = correctDecision ? decisionMax : 0;
  let note: string | undefined;
  if (correctDecision && confidence !== null && confidence < NEEDED) {
    decision = Math.round(decisionMax / 2);
    note = `Trafione, ale w chwili zatrzymania szansa wynosiła ${Math.round(confidence * 100)}%, poniżej ${Math.round(NEEDED * 100)}%.`;
  }
  const day = data.days.length;
  if (correctDecision && truth.minDays && day < truth.minDays) {
    decision = Math.round(decisionMax / 2);
    note = `Trafione, ale po ${day} ${day === 1 ? "dniu" : "dniach"} to jeszcze zgadywanie: przy tej próbie potrzeba co najmniej ${truth.minDays} dni.`;
  }
  if (unclear && !note) note = "Uznane: w Twoich danych różnica w zakupach nie doszła do 95% pewności.";
  if (!correctDecision) note = `Właściwa decyzja: „${round.decisions.find((d) => d.id === truth.decision)?.label ?? truth.decision}”.`;
  lines.push({ id: "decision", label: "Decyzja", earned: decision, max: decisionMax, note });

  const { key, lines: q } = answerLines(round, truth, data, state.answers, 25);
  lines.push(...q);

  // Zatrzymanie przed planowanym końcem to podglądanie, nie oszczędność.
  const tooEarly = !!truth.minDays && day < truth.minDays;
  let saving = 0;
  if (correctDecision && !tooEarly) {
    if (day <= truth.goodDays) saving = 15;
    else saving = Math.max(5, Math.round(15 - ((day - truth.goodDays) / Math.max(1, round.maxDays - truth.goodDays)) * 10));
  }
  lines.push({
    id: "budget",
    label: "Oszczędność budżetu",
    earned: saving,
    max: 15,
    note: tooEarly ? `Zatrzymanie przed ${truth.minDays}. dniem to podglądanie, nie oszczędność.` : correctDecision ? `Test trwał ${day} ${plural(day, "dzień", "dni", "dni")} (rozsądnie: do ${truth.goodDays}).` : "Punkty za oszczędność tylko przy trafnej decyzji.",
  });

  const points = lines.reduce((s, l) => s + l.earned, 0);
  const max = lines.reduce((s, l) => s + l.max, 0);
  const [first, second] = round.variants;
  const pSecond = second ? chanceBetter(cumulative(data, first.id, day, null), cumulative(data, second.id, day, null), round.primary, round.top === "visits") : null;
  return { points, max, lines, correctDecision, correctPrediction, confidence, pSecond, day, reveal: truth.reveal, truth: TRUTH_LINE[round.id] ?? "", key };
}

export function gradeChart(round: ChartRound, truth: ChartTruth, state: PlayState, data: ChartData): RoundResult {
  const lines: ScoreLine[] = [];
  const correctPrediction = state.prediction === truth.prediction;
  lines.push({ id: "prediction", label: "Typ na oko", earned: correctPrediction ? 10 : 0, max: 10 });
  const correctDecision = state.decision === truth.decision;
  lines.push({
    id: "decision",
    label: "Decyzja",
    earned: correctDecision ? 40 : 0,
    max: 40,
    note: correctDecision ? undefined : `Właściwa decyzja: „${round.decisions.find((d) => d.id === truth.decision)?.label ?? truth.decision}”.`,
  });
  const { key, lines: q } = answerLines(round, truth, data, state.answers, 50);
  lines.push(...q);
  const points = lines.reduce((s, l) => s + l.earned, 0);
  const max = lines.reduce((s, l) => s + l.max, 0);
  return { points, max, lines, correctDecision, correctPrediction, confidence: null, pSecond: null, day: 0, reveal: truth.reveal, truth: TRUTH_LINE[round.id] ?? "", key };
}
