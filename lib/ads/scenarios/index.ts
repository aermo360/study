/** Rejestr scenariuszy (tylko serwer: zawierają wzorcowe rozwiązania i ukryte błędy). */
import "server-only";
import type { Scenario } from "../scenario-types";
import { all } from "./registry";

export { SCENARIO_LIST, scenarioFor, presets, presetBlocksFor } from "./registry";
export type { ScenarioSummary, PresetBlock } from "./registry";

/** Wszystkie scenariusze w wariancie 0 (do testów i panelu). */
export function allScenarios(): Scenario[] {
  return all();
}
