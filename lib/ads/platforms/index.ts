/** Platformy symulatora. */
import type { PlatformId } from "../model";
import { googlePlatform } from "./google";
import { linkedinPlatform } from "./linkedin";
import { metaPlatform } from "./meta";
import { redditPlatform } from "./reddit";
import { tiktokPlatform } from "./tiktok";
import type { PlatformDef } from "./types";

export const PLATFORMS: Record<PlatformId, PlatformDef> = { meta: metaPlatform, tiktok: tiktokPlatform, google: googlePlatform, reddit: redditPlatform, linkedin: linkedinPlatform };

export function platformOf(id: PlatformId): PlatformDef {
  const p = PLATFORMS[id];
  if (!p) throw new Error(`Nieznana platforma ${id}`);
  return p;
}
