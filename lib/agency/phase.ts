/** Runda i wydarzenie sesji „Wojny agencji” z zegara gry. Tylko serwer. */
import "server-only";
import { clockOf, type GameSessionRow } from "@/lib/game/data";
import * as data from "./data";
import { eventOf, roundAt, type RoundId } from "./rules";

/** Runda z zegara (nigdy nie cofa się: osiągnięta runda zapisuje się w stanie sesji). */
export async function phaseOf(session: GameSessionRow, state: data.AgencyStateRow): Promise<{ state: data.AgencyStateRow; round: RoundId; event: string | null }> {
  const clock = clockOf(session);
  const durationS = session.durationMin * 60;
  const elapsed = clock.status === "lobby" ? 0 : Math.max(0, durationS - clock.remainingS);
  const round = roundAt(elapsed, durationS, state.forcedRound);
  if (clock.status !== "lobby" && round > (state.forcedRound ?? 1)) {
    await data.updateState(session.id, { forcedRound: round });
    state = await data.stateOf(session.id);
  }
  return { state, round, event: eventOf(round, state.crisisEvent, session.id) };
}

