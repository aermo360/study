/**
 * Spięcie rund, symulacji i oceny (czyste funkcje, bez bazy). Prawdę zna tylko serwer:
 * do przeglądarki idą runda (bez prawdy) i liczniki z symulacji do bieżącego dnia.
 */
import { gradeChart, gradeRace } from "./grade";
import type { ChartData, ChartTruth, PlayState, RaceData, RaceTruth, Round, RoundResult } from "./model";
import { CHART_BASE, TRUTH } from "./rounds";
import { chartData, raceData, seedOf } from "./sim";

export function playSeed(sessionId: number, playerId: number, roundId: string): number {
  return seedOf("ab", sessionId, playerId, roundId);
}

/** Dane, które gracz widzi: wyścig do dnia `day`, wykres od razu w całości. */
export function playData(round: Round, seed: number, day: number): RaceData | ChartData {
  if (round.kind === "race") return raceData(round, TRUTH[round.id] as RaceTruth, seed, day);
  return chartData(CHART_BASE[round.id], seed);
}

/**
 * Runda w wersji gracza. Lista decyzji i pytania przychodzą po typie „na oko”, a nazwa pułapki („SRM”, „interakcja”)
 * i slajd z rozwiązaniem dopiero po decyzji: wcześniej zdradzałyby odpowiedź.
 */
export function shownRound(round: Round, state: PlayState): Round {
  if (state.result) return round;
  const before = state.prediction === null;
  return { ...round, lesson: "", slide: undefined, decisions: before ? [] : round.decisions, questions: before ? [] : round.questions };
}

export function gradePlay(round: Round, state: PlayState, seed: number): RoundResult {
  if (round.kind === "race") return gradeRace(round, TRUTH[round.id] as RaceTruth, state, raceData(round, TRUTH[round.id] as RaceTruth, seed, state.day));
  return gradeChart(round, TRUTH[round.id] as ChartTruth, state, chartData(CHART_BASE[round.id], seed));
}
