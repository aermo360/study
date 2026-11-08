/** Regiony trybu przygodowego gry SEO. */
import type { Region } from "../../adventure/types";
import { seoRegion1 } from "./region-1";
import { seoRegion2 } from "./region-2";
import { seoRegion3 } from "./region-3";
import { seoRegion4 } from "./region-4";
import { seoRegion5 } from "./region-5";
import { seoRegion6 } from "./region-6";

export const SEO_REGIONS: Record<number, Region> = Object.fromEntries(
  [seoRegion1, seoRegion2, seoRegion3, seoRegion4, seoRegion5, seoRegion6].filter((r): r is Region => r !== null).map((r) => [r.id, r]),
);
