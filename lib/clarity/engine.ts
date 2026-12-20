/**
 * Spięcie rund, symulacji i oceny „Detektywa z mapą cieplną” (czyste funkcje, bez bazy).
 * Do przeglądarki idzie runda z dowodami z szumem gracza; klucz i ocena zostają na serwerze.
 */
import "server-only";
import { gradeRound } from "./grade";
import type { PlayState, Round, RoundResult } from "./model";
import { evidenceOf, seedOf } from "./sim";
import { TRUTH } from "./truth";

export function playSeed(sessionId: number, playerId: number, roundId: string): number {
  return seedOf("cl", sessionId, playerId, roundId);
}

/** Runda w wersji gracza: dowody z jego szumem. */
export function playRound(round: Round, seed: number): Round {
  return { ...round, evidence: evidenceOf(round, seed) };
}

export function gradePlay(round: Round, state: PlayState, seed: number): RoundResult {
  return gradeRound(round, TRUTH[round.id], state, seed);
}
