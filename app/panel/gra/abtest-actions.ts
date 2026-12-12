"use server";

/** Akcje prowadzącego dla „Wyścigu wariantów”: otwieranie rund i odsłona prawdy na rzutniku. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { abConfigOf, updateAbConfig } from "@/lib/abtest/data";
import { requireOwnGame } from "@/lib/game/lecturer";

const id = z.coerce.number().int().positive();

async function own(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "abtest") throw new Error("To nie jest sesja Wyścigu wariantów.");
  return { gameId, config: await abConfigOf(gameId) };
}

/** Ile rund jest otwartych (0–liczba rund). */
export async function setAbUnlockedAction(form: FormData) {
  const { gameId, config } = await own(form);
  const n = z.coerce.number().int().min(0).max(config.rounds.length).parse(form.get("unlocked"));
  await updateAbConfig(gameId, { unlocked: n });
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Runda, której prawdę i wyniki klasy pokazuje rzutnik (pusta = ranking). */
export async function setAbRevealAction(form: FormData) {
  const { gameId, config } = await own(form);
  const round = String(form.get("round") ?? "");
  await updateAbConfig(gameId, { revealed: config.rounds.includes(round) ? round : null });
  revalidatePath(`/panel/gra/${gameId}`);
}
