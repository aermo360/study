/**
 * Spięcie rund, symulacji i oceny „Detektywa z mapą cieplną” (czyste funkcje, bez bazy).
 * Do przeglądarki idzie runda z dowodami z szumem gracza; klucz i ocena zostają na serwerze.
 */
import "server-only";
import { gradeRound } from "./grade";
import type { Option, PlayState, Round, RoundResult } from "./model";
import { evidenceOf, seedOf } from "./sim";
import { TRUTH } from "./truth";

export function playSeed(sessionId: number, playerId: number, roundId: string): number {
  return seedOf("cl", sessionId, playerId, roundId);
}

/** Kolejność odpowiedzi inna u każdego gracza (stała po odświeżeniu); „Żaden…” zawsze na końcu. */
function shuffled(options: Option[], seed: number, key: string): Option[] {
  const rank = (o: Option) => (o.id === "none" ? Infinity : seedOf("cl-order", seed, key, o.id));
  return [...options].sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
}

/** Runda w wersji gracza: dowody z jego szumem i odpowiedzi w jego kolejności (klucz w rounds.ts ma właściwą na początku). */
export function playRound(round: Round, seed: number): Round {
  return {
    ...round,
    evidence: evidenceOf(round, seed),
    suspects: shuffled(round.suspects, seed, "suspects"),
    hypotheses: shuffled(round.hypotheses, seed, "hypotheses"),
    changes: shuffled(round.changes, seed, "changes"),
  };
}

/** To, co dostaje przeglądarka: hipotezy i zmiany dopiero w swoim kroku, a „czego uczy runda” po rundzie (zdradzałyby diagnozę). */
export function shownRound(round: Round, state: PlayState, seed: number): Round {
  const r = playRound(round, seed);
  if (state.result) return r;
  return { ...r, lesson: "", hypotheses: state.step >= 1 ? r.hypotheses : [], changes: state.step >= 2 ? r.changes : [] };
}

export function gradePlay(round: Round, state: PlayState, seed: number): RoundResult {
  return gradeRound(round, TRUTH[round.id], state, seed);
}
