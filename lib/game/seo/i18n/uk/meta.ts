/** Gra SEO: paczka po ukraińsku dla przeglądarki (ładowana na żądanie, lib/game/packs/i18n.ts). */
import type { PackMetaTr } from "../../../i18n/content";
import { COMMON } from "./common";
import { PRIMER_1, REGION_1, WORLD_1 } from "./region-1";
import { PRIMER_2, REGION_2, WORLD_2 } from "./region-2";
import { PRIMER_3, REGION_3, WORLD_3 } from "./region-3";
import { PRIMER_4, REGION_4, WORLD_4 } from "./region-4";
import { PRIMER_5, REGION_5, WORLD_5 } from "./region-5";
import { PRIMER_6, REGION_6, WORLD_6 } from "./region-6";

export const SEO_META_UK: PackMetaTr = {
  ...COMMON,
  worlds: { 1: WORLD_1, 2: WORLD_2, 3: WORLD_3, 4: WORLD_4, 5: WORLD_5, 6: WORLD_6 },
  primers: { 1: PRIMER_1, 2: PRIMER_2, 3: PRIMER_3, 4: PRIMER_4, 5: PRIMER_5, 6: PRIMER_6 },
  regions: { 1: REGION_1, 2: REGION_2, 3: REGION_3, 4: REGION_4, 5: REGION_5, 6: REGION_6 },
};
