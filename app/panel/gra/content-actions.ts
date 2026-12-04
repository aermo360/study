"use server";

/** Akcje prowadzącego dla symulatora SEO i treści: wybór zadań w sesji. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { setContentScenarios } from "@/lib/content/data";
import { CONTENT_PRESETS, CONTENT_SCENARIO_LIST } from "@/lib/content/server";
import { requireOwnGame } from "@/lib/game/lecturer";

const id = z.coerce.number().int().positive();

export async function setContentScenariosAction(form: FormData) {
  const gameId = id.parse(form.get("id"));
  const { session } = await requireOwnGame(gameId);
  if (!session || session.game !== "content") throw new Error("To nie jest sesja SEO i treści.");
  const preset = CONTENT_PRESETS.find((p) => p.id === form.get("preset"));
  const known = new Set(CONTENT_SCENARIO_LIST.map((s) => s.id));
  const scenarios = preset ? preset.scenarios : form.getAll("scenario").map(String).filter((s) => known.has(s));
  await setContentScenarios(gameId, scenarios.slice(0, 12));
  revalidatePath(`/panel/gra/${gameId}`);
}
