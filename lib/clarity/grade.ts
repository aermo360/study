/**
 * Ocena rundy „Detektywa z mapą cieplną” (tylko serwer: zna klucz).
 * Diagnoza 40 (element 25 + sygnał 15; odpowiedź „blisko” to połowa), hipoteza 30, zmiana do testu 0–30 wg klucza.
 * Punkty liczą się wyłącznie z wyborów gracza, nie z losowego wyniku testu: szum testu tylko pokazuje, jak wyglądałby wynik.
 */
import { MAX_POINTS, type Option, type PlayState, type Round, type RoundResult, type ScoreLine, type Truth } from "./model";
import { simulateTest } from "./sim";

const labelOf = (opts: Option[], id: string | null) => opts.find((o) => o.id === id)?.label ?? id ?? "–";

/** Punkty za wybór z kluczem „best/full/ok”: pełne, połowa albo zero. */
function pick(given: string | null, key: { best: string; full?: string[]; ok?: string[] }, max: number): number {
  if (given === key.best || (given && key.full?.includes(given))) return max;
  if (given && key.ok?.includes(given)) return Math.round(max / 2);
  return 0;
}

export function gradeRound(round: Round, truth: Truth, state: PlayState, seed: number): RoundResult {
  const lines: ScoreLine[] = [];
  const el = pick(state.element, truth.element, MAX_POINTS.element);
  lines.push({
    id: "element",
    label: "Diagnoza: element",
    earned: el,
    max: MAX_POINTS.element,
    note: el === MAX_POINTS.element ? undefined : `${el ? "Blisko. " : ""}Najlepiej: „${labelOf(round.suspects, truth.element.best)}”.`,
  });
  const sg = pick(state.signal, truth.signal, MAX_POINTS.signal);
  lines.push({
    id: "signal",
    label: "Diagnoza: sygnał",
    earned: sg,
    max: MAX_POINTS.signal,
    note: sg === MAX_POINTS.signal ? undefined : `${sg ? "Blisko. " : ""}Najlepiej: „${labelOf(round.signals, truth.signal.best)}”.`,
  });
  const hyOk = state.hypothesis === truth.hypothesis;
  lines.push({
    id: "hypothesis",
    label: "Hipoteza",
    earned: hyOk ? MAX_POINTS.hypothesis : 0,
    max: MAX_POINTS.hypothesis,
    note: hyOk ? undefined : `Pułapka: ${truth.traps[state.hypothesis ?? ""] ?? "hipoteza bez pokrycia w danych"}.`,
  });

  const bestChange = Object.entries(truth.changes).sort((a, b) => b[1].score - a[1].score)[0][0];
  const chosen = truth.changes[state.change ?? ""] ?? { score: 0, uplift: 0, skip: false, untestable: false };
  lines.push({
    id: "change",
    label: "Zmiana do testu",
    earned: Math.min(MAX_POINTS.change, chosen.score),
    max: MAX_POINTS.change,
    note: chosen.score >= MAX_POINTS.change ? undefined : `${chosen.score ? "Pomaga, ale słabiej. " : ""}Najlepiej: „${labelOf(round.changes, bestChange)}”.`,
  });

  // Test wybranej zmiany; przy „nie testujemy” pokazujemy test zmiany-pokusy jako „co by było”.
  const skipped = Boolean(chosen.skip);
  const tested = skipped ? (truth.ghost ?? bestChange) : (state.change ?? bestChange);
  const test = { ...simulateTest(round, tested, truth.changes[tested]?.uplift ?? 0, skipped, seed), untestable: Boolean(chosen.untestable) };

  const why: string[] = [];
  if (el < MAX_POINTS.element && state.element && truth.why.element[state.element]) why.push(truth.why.element[state.element]);
  if (sg < MAX_POINTS.signal && state.signal && truth.why.signal[state.signal]) why.push(truth.why.signal[state.signal]);
  if (!hyOk && state.hypothesis && truth.why.hypothesis[state.hypothesis]) why.push(truth.why.hypothesis[state.hypothesis]);
  if (chosen.score < MAX_POINTS.change && state.change && truth.why.change[state.change]) why.push(truth.why.change[state.change]);

  const points = lines.reduce((s, l) => s + l.earned, 0);
  const max = lines.reduce((s, l) => s + l.max, 0);
  return {
    points,
    max,
    lines,
    correct: { element: el === MAX_POINTS.element, signal: sg === MAX_POINTS.signal, hypothesis: hyOk, change: chosen.score >= MAX_POINTS.change },
    test,
    truth: truth.truth,
    reveal: truth.reveal,
    best: {
      element: labelOf(round.suspects, truth.element.best),
      signal: labelOf(round.signals, truth.signal.best),
      hypothesis: labelOf(round.hypotheses, truth.hypothesis),
      change: labelOf(round.changes, bestChange),
    },
    why,
  };
}
