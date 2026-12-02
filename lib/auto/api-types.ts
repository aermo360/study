/** Kształty odpowiedzi akcji symulatora automatyzacji (gra i piaskownica). Bez importów z serwera. */
import type { Grade } from "../ads/model";
import type { Issue } from "./engine";
import type { StepProgress } from "./grade";
import type { AutoDoc } from "./model";
import type { AutoScenarioSummary, PublicAutoScenario } from "./scenario-types";

export type VersionMeta = { n: number; name: string; description: string; at: string };

export type OpenedAuto = {
  scenario: PublicAutoScenario;
  draft: AutoDoc;
  revision: number;
  versions: VersionMeta[];
  live: AutoDoc | null;
  publishes: number;
  grade: Grade | null;
};

export type Fail = { ok: false; error: string; offline?: true };

export type OpenResult = { ok: true; opened: OpenedAuto } | Fail;
export type SaveResult = { ok: true; revision: number } | { ok: false; error: string; conflict: true; revision: number; draft: AutoDoc } | Fail;
export type ProgressResult = { ok: true; steps: StepProgress[] } | Fail;
export type PublishResult = { ok: true; grade: Grade; versions: VersionMeta[]; live: AutoDoc; publishes: number; revision: number } | { ok: false; error: string; issues?: Issue[] } | Fail;

export type AutoBackend = {
  open: (scenarioId: string) => Promise<OpenResult>;
  save: (scenarioId: string, revision: number, draft: AutoDoc) => Promise<SaveResult>;
  publish: (scenarioId: string, draft: AutoDoc, meta: { name: string; description: string }) => Promise<PublishResult>;
  reset: (scenarioId: string) => Promise<OpenResult>;
  progress: (scenarioId: string, draft: AutoDoc) => Promise<ProgressResult>;
  local?: boolean;
  localKey?: string;
};

export type AutoHome = { scenarios: (AutoScenarioSummary & { status: "new" | "draft" | "published"; pct: number | null; points: number | null })[] };
