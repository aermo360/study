"use server";

/** Akcje prowadzącego w „Wojnie agencji”: przyspieszenie rundy i wybór wydarzenia kryzysu. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwnGame } from "@/lib/game/lecturer";
import * as data from "@/lib/agency/data";
import { agencyEvent } from "@/lib/agency/events";
import { phaseOf } from "@/lib/agency/phase";
import { CRISIS_EVENTS, LIMIT_RANGE, ROUNDS, nextRound } from "@/lib/agency/rules";
import { addEvent, clockOf } from "@/lib/game/data";

const id = z.coerce.number().int().positive();

async function agencySession(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "agencje") throw new Error("To nie jest sesja „Wojny agencji”.");
  return { gameId, session };
}

/** Następna runda od razu (runda nigdy się nie cofa; zegar gry dalej przesuwa kolejne). */
export async function nextAgencyRound(form: FormData) {
  const { gameId, session } = await agencySession(form);
  // Liczy się runda, którą prowadzący widział przy kliknięciu: podwójny klik albo zegar, który właśnie ją zmienił, nie przeskoczy następnej.
  const from = z.coerce.number().int().min(1).max(4).parse(form.get("from"));
  const { round } = await phaseOf(session, await data.stateOf(gameId));
  const next = nextRound(from, round, clockOf(session).status);
  if (next === null) return revalidatePath(`/panel/gra/${gameId}`);
  await data.updateState(gameId, { forcedRound: next });
  const info = ROUNDS.find((r) => r.id === next)!;
  await addEvent({ sessionId: gameId, kind: "agency:round", message: `🏙️ Runda ${next}: ${info.name}. ${info.lead}` });
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function setCrisisEvent(form: FormData) {
  const { gameId } = await agencySession(form);
  const event = z.enum(CRISIS_EVENTS).parse(form.get("event"));
  await data.updateState(gameId, { crisisEvent: event });
  const state = await data.stateOf(gameId);
  if ((state.forcedRound ?? 1) === 3) await addEvent({ sessionId: gameId, kind: "agency:event", message: `${agencyEvent(event)!.icon} ${agencyEvent(event)!.title}! ${agencyEvent(event)!.text}` });
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Limity przetargu na żywo: ile agencji na klienta i ile otwartych zleceń na agencję. Już przyjęte zlecenia zostają. */
export async function setAgencyLimits(form: FormData) {
  const { gameId } = await agencySession(form);
  const limits = z
    .object({
      maxPerClient: z.coerce.number().int().min(LIMIT_RANGE.perClient[0]).max(LIMIT_RANGE.perClient[1]),
      maxActive: z.coerce.number().int().min(LIMIT_RANGE.active[0]).max(LIMIT_RANGE.active[1]),
    })
    .parse({ maxPerClient: form.get("maxPerClient"), maxActive: form.get("maxActive") });
  const before = await data.stateOf(gameId);
  await data.updateState(gameId, limits);
  if (before.maxPerClient !== limits.maxPerClient || before.maxActive !== limits.maxActive)
    await addEvent({ sessionId: gameId, kind: "agency:limits", message: `📋 Nowe zasady przetargu: do ${limits.maxPerClient} agencji na klienta, do ${limits.maxActive} otwartych zleceń na agencję.` });
  revalidatePath(`/panel/gra/${gameId}`);
}
