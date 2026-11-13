/**
 * Definicja platformy reklamowej: wszystko, co widać w jej kreatorze (cele, pola, opcje, polskie etykiety, limity)
 * i jej reguły walidacji. Ten moduł trafia do przeglądarki: nie importuj tu scenariuszy ani ukrytych cech kreacji.
 */
import type { Aspect, Campaign, Issue, PlatformId } from "../model";

/** Co liczy kolumna „Wyniki” dla danego celu skuteczności. */
export type ResultKind =
  | "conversion"
  | "value"
  | "lpv"
  | "link_click"
  | "reach"
  | "impressions"
  | "ad_recall"
  | "thruplay"
  | "engagement"
  | "lead"
  | "message"
  | "call"
  | "install";

export type GoalDef = {
  id: string;
  label: string;
  help: string;
  result: ResultKind;
  /** Wymaga zbioru danych (piksela) i zdarzenia konwersji. */
  needsPixel?: boolean;
};

export type LocationDef = { id: string; label: string; help: string; goals: GoalDef[] };

export type ObjectiveDef = {
  id: string;
  label: string;
  /** Krótki opis w oknie wyboru celu. */
  help: string;
  /** „Dobre do:” w oknie wyboru celu. */
  goodFor: string[];
  /** Lokalizacje konwersji; cel bez wyboru lokalizacji ma jedną z `hidden: true`. */
  locations: LocationDef[];
  hiddenLocation?: boolean;
};

export type PlacementDef = { id: string; label: string; group: string; aspects: Partial<Record<Aspect, number>> };

export type Option = { id: string; label: string; help?: string };

export type Bench = {
  /** Bazowy CPM w zł. */
  cpm: number;
  /** Bazowy CTR (link) jako ułamek. */
  ctr: number;
  /** Ile zdarzeń optymalizacji w 7 dni kończy fazę nauki. */
  learningEvents: number;
  /** Minimalny budżet dzienny w zł. */
  minDaily: number;
};

export type PlatformDef = {
  id: PlatformId;
  name: string;
  /** Nazwy poziomów: kampania / zestaw reklam / reklama. */
  levels: { campaign: string; adSet: string; adSets: string; ad: string; ads: string };
  objectives: ObjectiveDef[];
  placements: PlacementDef[];
  ctas: Option[];
  bidStrategies: Option[];
  specialCategories: Option[];
  events: Option[];
  limits: { primaryText: number; headline: number; description: number };
  bench: Bench;
  /** Problemy konfiguracji (błędy blokują publikację). `today` = dzisiejsza data w kalendarzu scenariusza. */
  validate(c: Campaign, today: string, aspectOf: (mediaId: string) => Aspect | undefined): Issue[];
};

export function objectiveOf(p: PlatformDef, id: string | null): ObjectiveDef | undefined {
  return id ? p.objectives.find((o) => o.id === id) : undefined;
}

export function locationOf(p: PlatformDef, objective: string | null, location: string): LocationDef | undefined {
  return objectiveOf(p, objective)?.locations.find((l) => l.id === location);
}

export function goalOf(p: PlatformDef, objective: string | null, location: string, goal: string): GoalDef | undefined {
  return locationOf(p, objective, location)?.goals.find((g) => g.id === goal);
}

export function labelOf(list: Option[], id: string): string {
  return list.find((o) => o.id === id)?.label ?? id;
}
