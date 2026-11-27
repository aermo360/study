"use server";

/** Akcje prowadzącego dla symulatora Menedżera tagów: wybór zadań w sesji. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwnGame } from "@/lib/game/lecturer";
import { setGtmScenarios } from "@/lib/gtm/data";
import { GTM_PRESETS, GTM_SCENARIO_LIST } from "@/lib/gtm/scenarios";

const id = z.coerce.number().int().positive();

export async function setGtmScenariosAction(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "gtm") throw new Error("To nie jest sesja Menedżera tagów.");
  const preset = GTM_PRESETS.find((p) => p.id === form.get("preset"));
  const known = new Set(GTM_SCENARIO_LIST.map((s) => s.id));
  const scenarios = preset ? preset.scenarios : form.getAll("scenario").map(String).filter((s) => known.has(s));
  await setGtmScenarios(gameId, scenarios.slice(0, 12));
  revalidatePath(`/panel/gra/${gameId}`);
}
