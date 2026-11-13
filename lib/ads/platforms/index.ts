/** Platformy symulatora. Google i Reddit dochodzą w kolejnych wydaniach. */
import type { PlatformId } from "../model";
import { metaPlatform } from "./meta";
import { tiktokPlatform } from "./tiktok";
import type { PlatformDef } from "./types";

export const PLATFORMS: Partial<Record<PlatformId, PlatformDef>> = { meta: metaPlatform, tiktok: tiktokPlatform };

export function platformOf(id: PlatformId): PlatformDef {
  const p = PLATFORMS[id];
  if (!p) throw new Error(`Platforma ${id} nie jest jeszcze gotowa`);
  return p;
}
