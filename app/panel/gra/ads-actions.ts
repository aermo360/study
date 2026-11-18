"use server";

/** Akcje prowadzącego dla symulatora kampanii: scenariusze, tempo, przewijanie czasu w rundach. */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth-guard";
import { configOf, updateConfig } from "@/lib/ads/data";
import { presets, SCENARIO_LIST } from "@/lib/ads/scenarios";
import { sessionById } from "@/lib/game/data";

const id = z.coerce.number().int().positive();

async function adsSession(form: FormData) {
  await requireOwner();
  const gameId = id.parse(form.get("id"));
  const session = await sessionById(gameId);
  if (!session || session.game !== "ads") throw new Error("To nie jest sesja symulatora.");
  return gameId;
}

export async function setAdsScenarios(form: FormData) {
  const gameId = await adsSession(form);
  const preset = presets.find((p) => p.id === form.get("preset"));
  const known = new Set(SCENARIO_LIST.map((s) => s.id));
  const scenarios = preset ? preset.scenarios : form.getAll("scenario").map(String).filter((s) => known.has(s));
  await updateConfig(gameId, { scenarios: scenarios.slice(0, 12) });
  revalidatePath(`/panel/gra/${gameId}`);
}

export async function setAdsPacing(form: FormData) {
  const gameId = await adsSession(form);
  const pacing = z.enum(["self", "lecturer"]).parse(form.get("pacing"));
  await updateConfig(gameId, { pacing });
  revalidatePath(`/panel/gra/${gameId}`);
}

/** Rundy: +N dni dla całej grupy (od 0 do 30). */
export async function advanceAdsDays(form: FormData) {
  const gameId = await adsSession(form);
  const by = z.coerce.number().int().min(-30).max(30).parse(form.get("by"));
  const config = await configOf(gameId);
  const reset = form.get("reset") === "1";
  await updateConfig(gameId, { simDay: reset ? 0 : Math.max(0, Math.min(30, config.simDay + by)) });
  revalidatePath(`/panel/gra/${gameId}`);
}
