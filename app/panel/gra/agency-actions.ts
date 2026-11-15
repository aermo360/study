"use server";

/** Akcje prowadzącego w „Wojnie agencji”: przyspieszenie rundy i wybór wydarzenia kryzysu. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import * as data from "@/lib/agency/data";
import { agencyEvent } from "@/lib/agency/events";
import { CRISIS_EVENTS, ROUNDS } from "@/lib/agency/rules";
import { addEvent, sessionById } from "@/lib/game/data";

const id = z.coerce.number().int().positive();

async function agencySession(form: FormData) {
  await requireAuth();
  const gameId = id.parse(form.get("id"));
  const session = await sessionById(gameId);
  if (!session || session.game !== "agencje") throw new Error("To nie jest sesja „Wojny agencji”.");
  return gameId;
}

/** Następna runda od razu (runda nigdy się nie cofa; zegar gry dalej przesuwa kolejne). */
export async function nextAgencyRound(form: FormData) {
  const gameId = await agencySession(form);
  const state = await data.stateOf(gameId);
  const next = Math.min(4, (state.forcedRound ?? 1) + 1);
  await data.updateState(gameId, { forcedRound: next });
  const info = ROUNDS.find((r) => r.id === next)!;
  await addEvent({ sessionId: gameId, kind: "agency:round", message: `🏙️ Runda ${next}: ${info.name}. ${info.lead}` });
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function setCrisisEvent(form: FormData) {
  const gameId = await agencySession(form);
  const event = z.enum(CRISIS_EVENTS).parse(form.get("event"));
  await data.updateState(gameId, { crisisEvent: event });
  const state = await data.stateOf(gameId);
  if ((state.forcedRound ?? 1) === 3) await addEvent({ sessionId: gameId, kind: "agency:event", message: `${agencyEvent(event)!.icon} ${agencyEvent(event)!.title}! ${agencyEvent(event)!.text}` });
  revalidatePath(`/panel/gra/${gameId}`);
}
