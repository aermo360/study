"use server";

/** Akcje prowadzącego dla symulatora automatyzacji z AI: wybór zadań w sesji. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setAutoScenarios } from "@/lib/auto/data";
import { AUTO_PRESETS, AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";
import { requireOwnGame } from "@/lib/game/lecturer";

const id = z.coerce.number().int().positive();

export async function setAutoScenariosAction(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "auto") throw new Error("To nie jest sesja Automatyzacji z AI.");
  const preset = AUTO_PRESETS.find((p) => p.id === form.get("preset"));
  const known = new Set(AUTO_SCENARIO_LIST.map((s) => s.id));
  const scenarios = preset ? preset.scenarios : form.getAll("scenario").map(String).filter((s) => known.has(s));
  await setAutoScenarios(gameId, scenarios.slice(0, 12));
  revalidatePath(`/panel/gra/${gameId}`);
}
