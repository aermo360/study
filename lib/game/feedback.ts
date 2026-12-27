/**
 * Informacja zwrotna po odpowiedzi: żart, potem konkret (dlaczego Twoja odpowiedź jest zła,
 * dlaczego poprawna jest poprawna, podgląd na żywo, link do slajdu). Czysta funkcja.
 */
import type { CardKind } from "./cards";
import { LOSE_LINES, RETRY_LINES, STREAK_LINES, WIN_LINES, pick } from "./copy";
import type { Lang } from "./i18n";
import { tr } from "./i18n/ui";
import type { Verdict } from "./judge";
import { publicId, publicSpot } from "./public";
import type { SlideRef, Snippet, Task } from "./types";

export type Reveal =
  | { type: "choice"; answer: number; /** Numer poprawnej opcji w przeglądarce (lib/game/public.ts). */ answerId: number; options: string[] }
  | { type: "duel"; answer: string }
  | { type: "swipe"; items: { text: string; fact: boolean; ok: boolean; why: string }[] }
  | { type: "pairs"; pairs: { left: string; right: string }[] }
  | { type: "lines"; lines: string[] }
  | { type: "gaps"; gaps: { answer: string; why: string; ok: boolean }[] }
  | { type: "bugs"; bugs: { line: number; text: string; why: string }[] }
  | { type: "value"; value: string }
  | { type: "spots"; spots: { id: string; why: string; problem: boolean }[] }
  | { type: "solution"; snippet: Snippet; edit: "html" | "css" | "both" }
  | { type: "selector"; selector: string };

export type Feedback = {
  finished: boolean;
  correct: boolean;
  points: number;
  attempts: number;
  /** Żart albo pochwała. */
  line: string;
  /** Wyjaśnienia dopasowane do odpowiedzi gracza (np. dlaczego wybrana opcja jest zła). */
  why: string[];
  explain?: string;
  reveal?: Reveal;
  live?: Task["live"];
  slide?: SlideRef;
  /** Podpowiedź po 2. błędzie: które części są jeszcze źle. */
  wrong?: (number | string)[];
  missing?: number;
  streak?: number;
  streakLine?: string;
  card?: CardKind | null;
  rematchScheduled?: boolean;
};

export type FeedbackContext = {
  finished: boolean;
  attempts: number;
  points: number;
  streak: number;
  card: CardKind | null;
  rematchScheduled: boolean;
  solutionShown: boolean;
  /** Odpowiedź wpisana/wybrana (z payloadu), do dopasowania wyjaśnień. */
  chosen?: number | string;
  /** Odpowiedź gracza na luki (cloze), żeby pokazać, które były dobre. */
  values?: string[];
  /** Język gracza (żarty, seria, komunikaty); zadanie przychodzi już przetłumaczone. Domyślnie polski. */
  lang?: Lang;
};

export function reveal(task: Task, verdict: Verdict, ctx: Pick<FeedbackContext, "values">): Reveal | undefined {
  const wrong = new Set(verdict.wrong ?? []);
  switch (task.type) {
    case "quiz":
    case "color":
      return { type: "choice", answer: task.answer, answerId: publicId(task, task.answer), options: task.options };
    case "duel":
      return { type: "duel", answer: task.answer === "a" ? task.a : task.b };
    case "swipe":
      return { type: "swipe", items: task.statements.map((s, i) => ({ text: s.text, fact: s.fact, ok: !wrong.has(i), why: s.why })) };
    case "match":
      return { type: "pairs", pairs: task.pairs };
    case "order":
      return { type: "lines", lines: task.lines };
    case "cloze":
      return { type: "gaps", gaps: task.gaps.map((g, i) => ({ answer: g.accept[0], why: g.why, ok: ctx.values ? !wrong.has(i) : false })) };
    case "spot":
      return { type: "bugs", bugs: Object.entries(task.bugs).map(([line, why]) => ({ line: Number(line), text: task.lines[Number(line)], why })) };
    case "numeric":
      return { type: "value", value: `${task.answer} ${task.unit}` };
    case "rebus":
      return { type: "value", value: task.accept[0] };
    case "hotspot":
      return {
        type: "spots",
        spots: [
          ...Object.entries(task.spots).map(([id, why]) => ({ id: publicSpot(task, id), why, problem: true })),
          ...Object.entries(task.decoys).map(([id, why]) => ({ id: publicSpot(task, id), why, problem: false })),
        ],
      };
    case "code":
      return { type: "solution", snippet: task.solution, edit: task.edit };
    case "selector":
      return { type: "selector", selector: task.solution };
  }
}

/** Wyjaśnienia dopasowane do błędu gracza. */
function whyFor(task: Task, verdict: Verdict, chosen: number | string | undefined, lang: Lang): string[] {
  switch (task.type) {
    case "quiz":
    case "color":
      return typeof chosen === "number" && chosen !== task.answer && task.whyWrong[chosen] ? [task.whyWrong[chosen]] : [];
    case "duel":
    case "rebus":
      return verdict.correct ? [] : [task.whyWrong];
    case "numeric": {
      if (verdict.correct) return [];
      const n = typeof chosen === "number" ? chosen : NaN;
      return [task.whyWrong[n] ?? task.fallbackWhy];
    }
    case "swipe":
      return verdict.oneSided ? [tr(lang, "Wszystkie odpowiedzi w tę samą stronę nie dają punktów. Przeczytaj stwierdzenia: są wśród nich fakty i fejki.")] : [];
    case "spot":
      return (verdict.wrong ?? []).map((l) => tr(lang, "Linia {n} jest w porządku: `{code}`.", { n: Number(l) + 1, code: task.lines[Number(l)]?.trim() ?? "undefined" }));
    case "hotspot":
      return (verdict.wrong ?? []).map((id) => task.decoys[String(id)]).filter(Boolean);
    default:
      return [];
  }
}

export function buildFeedback(task: Task, verdict: Verdict, ctx: FeedbackContext): Feedback {
  const seed = `${task.id}:${ctx.attempts}`;
  const lang = ctx.lang ?? "pl";
  const ok = verdict.correct && !ctx.solutionShown;
  // Własne docinki zadania są już w języku gracza; wspólne rymy (copy.ts) tłumaczy słownik.
  const line = ok ? tr(lang, pick(WIN_LINES, seed)) : ctx.finished ? (task.roasts?.length ? pick(task.roasts, seed) : tr(lang, pick(LOSE_LINES, seed))) : tr(lang, pick(RETRY_LINES, seed));
  const base: Feedback = {
    finished: ctx.finished,
    correct: ok,
    points: ctx.points,
    attempts: ctx.attempts,
    line,
    why: whyFor(task, verdict, ctx.chosen, lang),
  };
  if (!ctx.finished) {
    // Podpowiedź „co jest jeszcze źle” dopiero od 2. próby: pierwszy błąd to szansa, żeby pomyśleć samemu.
    // Przy klikaniu błędów wyjaśnienie wskazuje złe kliknięcie, więc też czeka.
    const picks = task.type === "spot" || task.type === "hotspot";
    if (ctx.attempts < 2) return picks ? { ...base, why: [] } : base;
    const wrong = task.type === "hotspot" ? verdict.wrong?.map((id) => publicSpot(task, String(id))) : verdict.wrong;
    return { ...base, wrong, missing: verdict.missing };
  }
  return {
    ...base,
    explain: task.explain,
    reveal: reveal(task, verdict, ctx),
    live: task.live,
    slide: task.slide,
    streak: ctx.streak,
    streakLine: STREAK_LINES[ctx.streak] === undefined ? undefined : tr(lang, STREAK_LINES[ctx.streak]),
    card: ctx.card,
    rematchScheduled: ctx.rematchScheduled,
  };
}
