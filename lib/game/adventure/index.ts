/** Regiony trybu przygodowego. Regiony bez mapy (jeszcze) gra się w trybie listy. */
import type { WorldId } from "../types";
import { region1 } from "./regions/region-1";
import type { Region } from "./types";

export const REGIONS: Partial<Record<WorldId, Region>> = { 1: region1 };

export function regionById(id: number): Region | undefined {
  return REGIONS[id as WorldId];
}
