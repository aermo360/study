/**
 * Teksty interfejsu, które nie są literałami w wywołaniu tłumaczenia, tylko danymi (osiągnięcia, karty,
 * komunikaty zegara, rymy po odpowiedzi). Komponenty tłumaczą je przez `t(dane.tytul)`, a test słownika
 * (ui.test.ts) bierze je stąd, żeby każdy miał przekład UA i RU.
 */
import { ACHIEVEMENTS } from "../adventure/achievements";
import { CARDS } from "../cards";
import { LOSE_LINES, RETRY_LINES, STREAK_LINES, WIN_LINES } from "../copy";
import { TEAM_MESSAGES } from "../teams";

/** Komunikaty zegara wpisywane do feedu przez panel (app/panel/gra/actions.ts). */
export const CLOCK_MESSAGES = {
  start: "▶️ Start!",
  pause: "⏸️ Pauza. Słuchamy prowadzącego.",
  resume: "▶️ Gramy dalej!",
  extend: "⏱️ Dogrywka: +10 minut.",
  unlimit: "♾️ Gra bez limitu czasu.",
  finish: "🏁 Koniec gry! Wyniki na rzutniku.",
  reopen: "↺ Gra znowu otwarta: grajcie dalej!",
} as const;

export function dynamicKeys(): string[] {
  return [
    ...Object.values(ACHIEVEMENTS).flatMap((a) => [a.title, a.text]),
    ...Object.values(CARDS).flatMap((c) => [c.name, c.description]),
    ...Object.values(CLOCK_MESSAGES),
    ...WIN_LINES,
    ...LOSE_LINES,
    ...RETRY_LINES,
    ...Object.values(STREAK_LINES),
    ...Object.values(TEAM_MESSAGES),
  ];
}
