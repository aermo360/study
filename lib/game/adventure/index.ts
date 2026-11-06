/** Regiony trybu przygodowego. Regiony bez mapy (null) gra się w trybie listy. */
import type { WorldId } from "../types";
import { region1 } from "./regions/region-1";
import { region2 } from "./regions/region-2";
import { region3 } from "./regions/region-3";
import { region4 } from "./regions/region-4";
import { region5 } from "./regions/region-5";
import { region6 } from "./regions/region-6";
import { region7 } from "./regions/region-7";
import type { Region } from "./types";

export const REGIONS: Partial<Record<WorldId, Region>> = Object.fromEntries(
  [region1, region2, region3, region4, region5, region6, region7].filter((r): r is Region => r !== null).map((r) => [r.id, r]),
);

export function regionById(id: number): Region | undefined {
  return REGIONS[id as WorldId];
}
