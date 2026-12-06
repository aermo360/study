import type { Lang } from "../i18n";
/**
 * Definicja platformy reklamowej: wszystko, co widać w jej kreatorze (cele, pola, opcje, polskie etykiety, limity)
 * i jej reguły walidacji. Ten moduł trafia do przeglądarki: nie importuj tu scenariuszy ani ukrytych cech kreacji.
 */
import type { Ad, AdSet, Aspect, Campaign, Issue, PlatformId, SlideRef } from "../model";
import type { Truth } from "../scenario-types";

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
  /** Jak platforma waży cechy kreacji (brak = wagi Meta, bez dodatkowych kar). */
  creative?: CreativeBias;
  /** Wypalenie kreacji: od jakiej częstotliwości i jak szybko spada CTR (brak = 2,5 i 0,22). */
  fatigue?: { start: number; rate: number };
  /** Od ilu osób grupa nie jest „zawężona na siłę” w ocenie (brak = 30 000). */
  minAudience?: number;
};

/** Cechy kreacji (jak w ukrytych cechach biblioteki), do haków platformy. */
export type TraitsLike = { hook: number; native: number; text: number; relevance: number };

/**
 * Wagi cech kreacji w jakości reklamy oraz kary: `hookCut` za słaby początek (hook < 0,5),
 * `nativeCut` za „spot” zamiast natywnej treści (native < 0,3). 0 = bez kary.
 */
export type CreativeBias = { hook: number; native: number; relevance: number; text: number; hookCut: number; nativeCut: number };

/** Słowa, które różnią się między platformami (w ocenie i podpowiedziach). */
export type PlatformTerms = {
  /** „grupę odbiorców Advantage+” / „automatyczne targetowanie” (biernik). */
  autoAudience: string;
  /** „umiejscowienia Advantage+” / „automatyczne umiejscowienie”. */
  autoPlacements: string;
  /** Gdzie kreacja jest pionowa: „relacjach i rolkach” / „kanale Dla Ciebie”. */
  verticalPlaces: string;
  /** „zbiór danych klienta” / „piksel TikTok klienta”. */
  pixel: string;
  /** Nazwa zdarzenia zakupu: „Purchase” / „Zakup”. */
  purchase: string;
  /** Zalecana wartość utm_source. */
  utmSource: string;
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
  terms: PlatformTerms;
  /** Slajdy z wyjaśnieniami dla pozycji oceny (id pozycji → slajd); brak = slajdy z decku o Meta. */
  slides?: Record<string, SlideRef>;
  /** Problemy konfiguracji (błędy blokują publikację). `today` = dzisiejsza data w kalendarzu scenariusza. */
  /** Komunikaty w języku `lang` (lib/ads/i18n; brak = polski). */
  validate(c: Campaign, today: string, aspectOf: (mediaId: string) => Aspect | undefined, lang?: Lang): Issue[];

  // ── Haki symulacji (Reddit). Brak haka = silnik liczy dokładnie tak jak przed ich dodaniem. ──
  /** Liczba osób, do których może trafić grupa reklam (zamiast szacunku z lokalizacji, wieku i zainteresowań). */
  audienceUsers?: (s: AdSet) => number;
  /** Mnożnik dopasowania odbiorców do prawdziwych klientów (np. trafność społeczności). */
  targetingFit?: (s: AdSet, truth: Truth) => number;
  /** Mnożnik jakości reklamy (CTR) za ton tekstu i komentarze. */
  adCtr?: (ad: Ad, traits: TraitsLike[]) => number;
  /** Mnożnik konwersji reklamy (np. komentarze pod nachalną reklamą odstraszają). */
  adCvr?: (ad: Ad, traits: TraitsLike[]) => number;
  /** Cechy posta tekstowego bez obrazu (format „text”); brak = platforma nie ma postów tekstowych. */
  textPost?: TraitsLike;
  /** Odsetek kliknięć kończących się wysłanym formularzem (LinkedIn: zależy od długości formularza); brak = 0,14. */
  leadRate?: (ad: Ad) => number;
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
