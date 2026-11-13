/** Platformy symulatora. Reddit dochodzi w kolejnym wydaniu. */
import type { PlatformId } from "../model";
import { googlePlatform } from "./google";
import { metaPlatform } from "./meta";
import { tiktokPlatform } from "./tiktok";
import type { PlatformDef } from "./types";

export const PLATFORMS: Partial<Record<PlatformId, PlatformDef>> = { meta: metaPlatform, tiktok: tiktokPlatform, google: googlePlatform };

export function platformOf(id: PlatformId): PlatformDef {
  const p = PLATFORMS[id];
  if (!p) throw new Error(`Platforma ${id} nie jest jeszcze gotowa`);
  return p;
}
