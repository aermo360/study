"use server";

/** Akcje prowadzącego dla „Detektywa z mapą cieplną”: otwieranie rund i odsłona omówienia na rzutniku. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clarityConfigOf, updateClarityConfig } from "@/lib/clarity/data";
import { requireOwnGame } from "@/lib/game/lecturer";

const id = z.coerce.number().int().positive();

async function own(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "clarity") throw new Error("To nie jest sesja Detektywa z mapą cieplną.");
  return { gameId, config: await clarityConfigOf(gameId) };
}

/** Ile rund jest otwartych (0–liczba rund). */
export async function setClarityUnlockedAction(form: FormData) {
  const { gameId, config } = await own(form);
  const n = z.coerce.number().int().min(0).max(config.rounds.length).parse(form.get("unlocked"));
  await updateClarityConfig(gameId, { unlocked: n });
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Runda, której omówienie i wybory klasy pokazuje rzutnik (pusta = ranking). */
export async function setClarityRevealAction(form: FormData) {
  const { gameId, config } = await own(form);
  const round = String(form.get("round") ?? "");
  await updateClarityConfig(gameId, { revealed: config.rounds.includes(round) ? round : null });
  revalidatePath(`/panel/gra/${gameId}`);
}
