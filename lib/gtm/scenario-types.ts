/**
 * Typy scenariuszy symulatora GTM. Same scenariusze (z wzorcowym kontenerem i ścieżkami oceny) są w lib/gtm/scenarios,
 * tylko na serwerze; do przeglądarki trafia PublicGtmScenario.
 */
import type { SlideRef } from "../ads/model";
import type { Step } from "./engine";
import type { GtmDoc, Run } from "./model";
import type { SiteId, SiteState } from "./sites";

/** Ścieżka użytkownika do oceny: kroki na stronie i stan startowy (np. numer zamówienia). */
export type Journey = { id: string; label: string; steps: Step[]; init?: Partial<SiteState> };

/** Wiersz planu pomiaru w briefie. */
export type PlanRow = { event: string; when: string; params: string; where: string };

export type GtmBrief = {
  paragraphs: string[];
  /** Plan pomiaru: co, kiedy, z jakimi parametrami, do której platformy. */
  plan: PlanRow[];
  /** Identyfikatory od klienta (piksel, G-…, konwersja). */
  ids: { label: string; value: string }[];
  /** Wskazówki na start (np. „zacznij od zmiennych”). */
  tips: string[];
};

/** Link do zbudowania w scenariuszu UTM. */
export type UtmTask = {
  id: string;
  label: string;
  /** Gdzie link będzie użyty i co ma mierzyć. */
  context: string;
};

export type Runs = Record<string, Run>;

/**
 * Krok zadania: co zrobić (punkty w briefie), podpowiedź na żądanie i sprawdzenia, które potwierdzają krok
 * (postęp w obszarze roboczym i ocena pogrupowana krokami). Krok bez sprawdzeń to krok informacyjny (np. podgląd).
 */
export type GtmStep = {
  title: string;
  detail: string[];
  hint: string;
  checks: string[];
  /** Krok „utwórz zmienną”: zrobiony, gdy jest stała z tą wartością, także zanim użyje jej jakikolwiek tag. */
  constant?: string;
};

export type GtmCheck = {
  id: string;
  label: string;
  points: number;
  why: string;
  fix: string;
  slide?: SlideRef;
  /** 1 = zaliczone, 0 = nie; ułamek = częściowo. */
  test: (runs: Runs, doc: GtmDoc) => number | boolean;
};

export type GtmScenario = {
  id: string;
  /** Do którego przedmiotu (presety i kolejność). */
  course: "sma" | "asm";
  kind: "brief" | "fix" | "utm";
  title: string;
  lead: string;
  minutes: number;
  maxPoints: number;
  ready: boolean;
  site: SiteId;
  client: { name: string; about: string };
  brief: GtmBrief;
  /** Adres, od którego zaczyna się podgląd. */
  previewUrl: string;
  utmTasks?: UtmTask[];
  /** Kroki zadania (brief, postęp, podpowiedzi, ocena). */
  steps: GtmStep[];
  /** Zadanie zaczyna się od wklejenia kodu kontenera do szablonu strony (doc.site). */
  install?: boolean;
  start: GtmDoc;
  /** Wzorcowe rozwiązanie (nigdy do przeglądarki studenta). */
  reference: GtmDoc;
  journeys: Journey[];
  checks: GtmCheck[];
};

export type PublicGtmScenario = Omit<GtmScenario, "reference" | "journeys" | "checks">;

export function publicGtmScenario(s: GtmScenario): PublicGtmScenario {
  const pub: Partial<GtmScenario> = { ...s };
  delete pub.reference;
  delete pub.journeys;
  delete pub.checks;
  return pub as PublicGtmScenario;
}

export type GtmScenarioSummary = { id: string; title: string; lead: string; kind: GtmScenario["kind"]; course: GtmScenario["course"]; minutes: number; maxPoints: number; site: SiteId };
