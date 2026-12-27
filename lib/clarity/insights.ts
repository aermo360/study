/**
 * Analityka prowadzącego dla „Detektywa z mapą cieplną” (czyste funkcje, tylko serwer: zna klucz):
 * jak klasa diagnozowała każdą rundę, które pułapki działały, jakie dowody oglądała i jakie zmiany wybierała.
 */
import "server-only";
import { people, plural } from "../abtest/text";
import { EVIDENCE_TABS, type EvidenceTab, type Option, type PlayState, type Round, type Truth } from "./model";
import { TRUTH } from "./truth";

export type PlayLite = { playerId: number; state: PlayState };

export type Verdict = "best" | "ok" | "wrong";
export type Bar = { id: string; label: string; count: number; verdict: Verdict; trap?: string };
export type StepId = "element" | "signal" | "hypothesis" | "change";

export const STEP_LABEL: Record<StepId, string> = {
  element: "Element",
  signal: "Sygnał",
  hypothesis: "Hipoteza",
  change: "Zmiana do testu",
};

export type RoundInsights = {
  roundId: string;
  started: number;
  finished: number;
  avgPoints: number | null;
  /** Odsetek najlepszych odpowiedzi w każdym kroku (z ukończonych). */
  bestPct: Record<StepId, number | null>;
  bars: Record<StepId, Bar[]>;
  /** Najczęstsze błędne odpowiedzi (wszystkie kroki), od największej liczby. */
  topWrong: Array<{ step: StepId; label: string; count: number; trap?: string }>;
  /** Odsetek graczy (po diagnozie), którzy otworzyli daną zakładkę dowodów. */
  seen: Record<EvidenceTab, number | null>;
  /** Wyniki testów: ile razy wynik „B wygrywa” / „przegrywa” / „bez rozstrzygnięcia”. */
  verdicts: { win: number; lose: number; flat: number; skipped: number };
};

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);

function verdictOf(step: StepId, truth: Truth, id: string): Verdict {
  if (step === "element" || step === "signal") {
    const k = truth[step];
    return id === k.best || ("full" in k && k.full?.includes(id)) ? "best" : k.ok?.includes(id) ? "ok" : "wrong";
  }
  if (step === "hypothesis") return id === truth.hypothesis ? "best" : "wrong";
  const max = Math.max(...Object.values(truth.changes).map((c) => c.score));
  const s = truth.changes[id]?.score ?? 0;
  return s >= max ? "best" : s > 0 ? "ok" : "wrong";
}

function options(round: Round, step: StepId): Option[] {
  return step === "element" ? round.suspects : step === "signal" ? round.signals : step === "hypothesis" ? round.hypotheses : round.changes;
}

export function roundInsights(round: Round, plays: PlayLite[]): RoundInsights {
  const truth = TRUTH[round.id];
  const started = plays.filter((p) => p.state.step > 0 || p.state.element !== null);
  const done = plays.filter((p) => p.state.result);
  const steps: StepId[] = ["element", "signal", "hypothesis", "change"];

  const bars = Object.fromEntries(
    steps.map((step) => {
      // Liczymy każdy zapisany wybór (diagnoza jest zapisana od razu, zanim gracz skończy rundę).
      const answered = plays.filter((p) => p.state[step] !== null);
      return [
        step,
        options(round, step).map((o) => ({
          id: o.id,
          label: o.label,
          count: answered.filter((p) => p.state[step] === o.id).length,
          verdict: verdictOf(step, truth, o.id),
          trap: step === "hypothesis" ? truth.traps[o.id] : undefined,
        })),
      ];
    }),
  ) as Record<StepId, Bar[]>;

  const bestPct = Object.fromEntries(
    steps.map((step) => {
      const answered = plays.filter((p) => p.state[step] !== null);
      return [step, pct(answered.filter((p) => verdictOf(step, truth, p.state[step]!) === "best").length, answered.length)];
    }),
  ) as Record<StepId, number | null>;

  const topWrong = steps
    .flatMap((step) => bars[step].filter((b) => b.verdict === "wrong" && b.count > 0).map((b) => ({ step, label: b.label, count: b.count, trap: b.trap })))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const diagnosed = plays.filter((p) => p.state.step >= 1);
  const seen = Object.fromEntries(EVIDENCE_TABS.map((t) => [t, pct(diagnosed.filter((p) => p.state.seen.includes(t)).length, diagnosed.length)])) as Record<EvidenceTab, number | null>;

  const verdicts = { win: 0, lose: 0, flat: 0, skipped: 0 };
  for (const p of done) {
    const t = p.state.result!.test;
    if (t.untestable) continue;
    if (t.skipped) verdicts.skipped++;
    else verdicts[t.verdict]++;
  }

  return {
    roundId: round.id,
    started: started.length,
    finished: done.length,
    avgPoints: done.length ? Math.round(done.reduce((s, p) => s + p.state.result!.points, 0) / done.length) : null,
    bestPct,
    bars,
    topWrong,
    seen,
    verdicts,
  };
}

/** Wnioski do omówienia, wyliczone z danych klasy. */
export function talkingPoints(round: Round, ins: RoundInsights): string[] {
  const out: string[] = [];
  if (!ins.started) return out;
  const top = ins.topWrong[0];
  if (top && top.count >= 2) out.push(`Najczęstszy błąd (${STEP_LABEL[top.step].toLowerCase()}): „${top.label}” (${people(top.count)})${top.trap ? `: pułapka „${top.trap}”` : ""}.`);
  const volume = ins.bars.signal.find((b) => b.id === "volume");
  if (volume && volume.verdict === "wrong" && volume.count) out.push(`${people(volume.count)} ${plural(volume.count, "uznała", "uznały", "uznało")} najjaśniejszą plamę za dowód: przypomnij, że liczba kliknięć to popularność, a nie frustracja.`);
  if (ins.seen.recordings !== null && ins.seen.recordings < 60) out.push(`${ins.seen.recordings ? `Tylko ${ins.seen.recordings}% osób obejrzało nagrania` : "Nikt nie obejrzał nagrań"} przed diagnozą: zapytaj, co z nich widać.`);
  if (ins.seen.scroll !== null && ins.seen.scroll < 50 && round.id === "newsletter") out.push(`${ins.seen.scroll ? `Mapę przewijania otworzyło tylko ${ins.seen.scroll}% osób` : "Nikt nie otworzył mapy przewijania"}, a to w niej jest odpowiedź.`);
  const el = ins.bestPct.element;
  const hy = ins.bestPct.hypothesis;
  if (el !== null && hy !== null && el - hy >= 25) out.push(`Element trafia ${el}% osób, a hipotezę tylko ${hy}%: łatwo wskazać miejsce, trudniej wyjaśnić przyczynę.`);
  if (ins.verdicts.flat) out.push(`${ins.verdicts.flat} ${plural(ins.verdicts.flat, "test skończył", "testy skończyły", "testów skończyło")} się bez rozstrzygnięcia: dobra okazja, by omówić moc testu i wielkość efektu.`);
  if (ins.verdicts.skipped) out.push(`${people(ins.verdicts.skipped)} ${plural(ins.verdicts.skipped, "zdecydowała", "zdecydowały", "zdecydowało")}, żeby niczego nie testować: zapytaj, po czym to poznali.`);
  return out;
}
