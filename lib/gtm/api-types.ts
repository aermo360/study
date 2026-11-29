/** Kształty odpowiedzi akcji symulatora GTM (gra i piaskownica). Bez importów z serwera. */
import type { Grade } from "../ads/model";
import type { ContainerIssue } from "./engine";
import type { GtmDoc } from "./model";
import type { StepProgress } from "./grade";
import type { GtmScenarioSummary, PublicGtmScenario } from "./scenario-types";

export type VersionMeta = { n: number; name: string; description: string; at: string };

export type OpenedGtm = {
  scenario: PublicGtmScenario;
  draft: GtmDoc;
  revision: number;
  versions: VersionMeta[];
  /** Opublikowana (najnowsza) wersja: do liczenia zmian w obszarze roboczym. */
  live: GtmDoc | null;
  publishes: number;
  grade: Grade | null;
};

export type Fail = { ok: false; error: string; offline?: true };

export type OpenResult = { ok: true; opened: OpenedGtm } | Fail;
export type SaveResult = { ok: true; revision: number } | { ok: false; error: string; conflict: true; revision: number; draft: GtmDoc } | Fail;
export type ProgressResult = { ok: true; steps: StepProgress[] } | Fail;

export type PublishResult = { ok: true; grade: Grade; versions: VersionMeta[]; live: GtmDoc; publishes: number; revision: number } | { ok: false; error: string; issues?: ContainerIssue[] } | Fail;

export type GtmBackend = {
  open: (scenarioId: string) => Promise<OpenResult>;
  save: (scenarioId: string, revision: number, draft: GtmDoc) => Promise<SaveResult>;
  publish: (scenarioId: string, draft: GtmDoc, meta: { name: string; description: string }) => Promise<PublishResult>;
  reset: (scenarioId: string) => Promise<OpenResult>;
  /** Postęp kroków na bieżącym szkicu (bez punktów i bez publikacji). */
  progress: (scenarioId: string, draft: GtmDoc) => Promise<ProgressResult>;
  /** Piaskownica: zapis kończy się w przeglądarce. */
  local?: boolean;
  /** Przedrostek klucza kopii w localStorage (gra: kod sesji i gracz), żeby szkic nie trafił do innej osoby na tym samym komputerze. */
  localKey?: string;
};

export type GtmHome = { scenarios: (GtmScenarioSummary & { status: "new" | "draft" | "published"; pct: number | null; points: number | null })[] };
