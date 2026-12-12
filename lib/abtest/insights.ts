/**
 * Analityka prowadzącego dla „Wyścigu wariantów” (czyste funkcje): jak klasa zdecydowała w każdej rundzie,
 * kiedy zatrzymywała testy, jak często intuicja zgadzała się z danymi i ilu było „fałszywych zwycięzców”.
 */
import type { PlayState, Round } from "./model";
import { TRUTH } from "./rounds";

export type PlayLite = { playerId: number; state: PlayState };

export type RoundInsights = {
  roundId: string;
  started: number;
  finished: number;
  avgPoints: number | null;
  correctDecisionPct: number | null;
  correctPredictionPct: number | null;
  avgDay: number | null;
  decisions: Array<{ id: string; label: string; count: number; right: boolean }>;
  predictions: Array<{ id: string; label: string; count: number; right: boolean }>;
  /** Dzień zatrzymania: trafne i nietrafne decyzje (tylko wyścig). */
  stopDays: Array<{ day: number; right: number; wrong: number }>;
  /** Intuicja kontra dane: typ trafny/nietrafny × decyzja trafna/nietrafna. */
  intuition: { bothRight: number; dataFixed: number; dataMisled: number; bothWrong: number };
  /** Decyzja „wariant X wygrywa” bez pokrycia w danych: zła albo przy szansie poniżej 95%. */
  falseWinners: number;
  /** Mediana szansy drugiego wariantu w chwili zatrzymania (0–100). */
  medianChance: number | null;
  questions: Array<{ id: string; label: string; answered: number; rightPct: number | null }>;
};

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function roundInsights(round: Round, plays: PlayLite[]): RoundInsights {
  const truth = TRUTH[round.id];
  const mine = plays.filter((p) => p.state.prediction !== null);
  const done = mine.filter((p) => p.state.result);
  const results = done.map((p) => p.state.result!);
  const variantIds = new Set(round.variants.map((v) => v.id));

  const decisions = round.decisions.map((d) => ({ id: d.id, label: d.label, count: done.filter((p) => p.state.decision === d.id).length, right: d.id === truth.decision }));
  const predictions = round.predictions.map((d) => ({ id: d.id, label: d.label, count: mine.filter((p) => p.state.prediction === d.id).length, right: d.id === truth.prediction }));

  const stopDays: RoundInsights["stopDays"] = [];
  if (round.kind === "race") {
    for (let day = 1; day <= round.maxDays; day++) {
      const at = done.filter((p) => p.state.day === day);
      stopDays.push({ day, right: at.filter((p) => p.state.result!.correctDecision).length, wrong: at.filter((p) => !p.state.result!.correctDecision).length });
    }
  }

  const intuition = { bothRight: 0, dataFixed: 0, dataMisled: 0, bothWrong: 0 };
  for (const r of results) {
    if (r.correctPrediction && r.correctDecision) intuition.bothRight++;
    else if (!r.correctPrediction && r.correctDecision) intuition.dataFixed++;
    else if (r.correctPrediction && !r.correctDecision) intuition.dataMisled++;
    else intuition.bothWrong++;
  }

  const falseWinners = done.filter((p) => {
    const d = p.state.decision ?? "";
    if (!variantIds.has(d)) return false;
    const r = p.state.result!;
    return !r.correctDecision || (r.confidence !== null && r.confidence < 0.95);
  }).length;

  const questions = round.questions.map((q) => {
    const answered = results.filter((r) => r.lines.some((l) => l.id === `q:${q.id}`));
    const right = answered.filter((r) => {
      const l = r.lines.find((x) => x.id === `q:${q.id}`)!;
      return l.earned > 0 && l.earned >= l.max;
    });
    return { id: q.id, label: q.label, answered: answered.length, rightPct: pct(right.length, answered.length) };
  });

  const chances = results.map((r) => r.pSecond).filter((x): x is number => x !== null).map((x) => x * 100);
  return {
    roundId: round.id,
    started: mine.length,
    finished: done.length,
    avgPoints: results.length ? Math.round(results.reduce((s, r) => s + r.points, 0) / results.length) : null,
    correctDecisionPct: pct(results.filter((r) => r.correctDecision).length, results.length),
    correctPredictionPct: pct(mine.filter((p) => p.state.prediction === truth.prediction).length, mine.length),
    avgDay: round.kind === "race" && done.length ? Math.round((done.reduce((s, p) => s + p.state.day, 0) / done.length) * 10) / 10 : null,
    decisions,
    predictions,
    stopDays,
    intuition,
    falseWinners,
    medianChance: median(chances),
    questions,
  };
}

/** Wnioski do omówienia, wyliczone z danych klasy. */
export function talkingPoints(round: Round, ins: RoundInsights): string[] {
  const out: string[] = [];
  if (!ins.finished) return out;
  const n = ins.finished;
  if (ins.falseWinners) out.push(`${ins.falseWinners} z ${n} osób ogłosiło zwycięzcę, którego dane nie potwierdzały (zły wariant albo szansa poniżej 95%).`);
  if (ins.intuition.dataFixed) out.push(`${ins.intuition.dataFixed} osób typowało źle, ale dane je poprawiły: o to chodzi w testach.`);
  if (ins.intuition.dataMisled) out.push(`${ins.intuition.dataMisled} osób miało dobrą intuicję, a mimo to podjęło złą decyzję: zapytaj, co ich przekonało.`);
  if (round.kind === "race") {
    const early = ins.stopDays.filter((d) => d.day <= 3).reduce((s, d) => s + d.right + d.wrong, 0);
    if (early) out.push(`${early} osób zatrzymało test w pierwszych 3 dniach.`);
  }
  const top = [...ins.decisions].sort((a, b) => b.count - a.count)[0];
  if (top && !top.right && top.count) out.push(`Najczęstsza decyzja była błędna: „${top.label}” (${top.count} osób).`);
  for (const q of ins.questions) if (q.rightPct !== null && q.rightPct < 60) out.push(`Pytanie „${q.label}”: tylko ${q.rightPct}% poprawnych odpowiedzi.`);
  return out;
}
