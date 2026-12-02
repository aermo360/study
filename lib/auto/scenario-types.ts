/**
 * Typy zadań symulatora automatyzacji. Zadania (ze wzorcem, rekordami ukrytymi i sprawdzeniami) są w lib/auto/scenarios
 * i zostają na serwerze; do przeglądarki trafia PublicAutoScenario z rekordami widocznymi.
 */
import type { SlideRef } from "../ads/model";
import type { AutoDoc, FormRecord, Run } from "./model";

/** Krok zadania (jak w symulatorze GTM): co zrobić, podpowiedź na żądanie i sprawdzenia, które go potwierdzają. */
export type AutoStep = {
  title: string;
  detail: string[];
  hint: string;
  checks: string[];
  /**
   * Gdzie pokazać palcem („Pokaż gdzie”): "module:<typ>" (moduł danego typu albo „+”, gdy go jeszcze nie ma),
   * "link:router" (filtr trasy), albo klucz elementu: run, switch, schedule, data, steps.
   */
  where?: string;
};

export type AutoCheck = {
  id: string;
  label: string;
  points: number;
  why: string;
  fix: string;
  slide?: SlideRef;
  /** 1 = zaliczone, 0 = nie; ułamek = częściowo. */
  test: (run: Run, doc: AutoDoc, records: FormRecord[]) => number | boolean;
};

export type AutoScenario = {
  id: string;
  kind: "brief" | "fix";
  title: string;
  lead: string;
  minutes: number;
  maxPoints: number;
  ready: boolean;
  client: { name: string; about: string };
  brief: { paragraphs: string[]; requirements: string[]; tips: string[] };
  steps: AutoStep[];
  /** Rekordy wejściowe: widoczne w „Danych testowych” i ukryte (tylko do oceny). */
  records: FormRecord[];
  start: AutoDoc;
  /** Wzorcowe rozwiązanie (nigdy do przeglądarki studenta poza „Wzorcem” w piaskownicy prowadzącego). */
  reference: AutoDoc;
  checks: AutoCheck[];
};

export type PublicAutoScenario = Omit<AutoScenario, "reference" | "checks" | "records"> & { records: FormRecord[] };

export function publicAutoScenario(s: AutoScenario): PublicAutoScenario {
  const pub: Partial<AutoScenario> = { ...s };
  delete pub.reference;
  delete pub.checks;
  return {
    ...(pub as PublicAutoScenario),
    records: s.records.filter((r) => !r.hidden),
  };
}

export type AutoScenarioSummary = {
  id: string;
  title: string;
  lead: string;
  kind: AutoScenario["kind"];
  minutes: number;
  maxPoints: number;
};
