/** Kształty odpowiedzi akcji symulatora SEO i treści (gra i piaskownica). Bez importów z serwera. */
import type { Grade } from "../ads/model";
import type { StepProgress } from "./grade";
import type { ContentDoc } from "./model";
import type { ContentScenarioSummary, PublicContentScenario } from "./scenarios";

export type VersionMeta = { n: number; name: string; description: string; at: string };

export type OpenedContent = { scenario: PublicContentScenario; draft: ContentDoc; revision: number; versions: VersionMeta[]; live: ContentDoc | null; publishes: number; grade: Grade | null };

export type Fail = { ok: false; error: string; offline?: true };
export type OpenResult = { ok: true; opened: OpenedContent } | Fail;
export type SaveResult = { ok: true; revision: number } | { ok: false; error: string; conflict: true; revision: number; draft: ContentDoc } | Fail;
export type ProgressResult = { ok: true; steps: StepProgress[] } | Fail;
export type PublishResult = { ok: true; grade: Grade; versions: VersionMeta[]; live: ContentDoc; publishes: number; revision: number } | Fail;

export type ContentBackend = {
  open: (scenarioId: string) => Promise<OpenResult>;
  save: (scenarioId: string, revision: number, draft: ContentDoc) => Promise<SaveResult>;
  publish: (scenarioId: string, draft: ContentDoc, meta: { name: string; description: string }) => Promise<PublishResult>;
  reset: (scenarioId: string) => Promise<OpenResult>;
  progress: (scenarioId: string, draft: ContentDoc) => Promise<ProgressResult>;
  local?: boolean;
  localKey?: string;
  /** Zadanie z plikami: wysłanie zmniejszonego obrazka; zwraca id pliku. */
  upload?: (scenarioId: string, file: Blob, name: string) => Promise<{ ok: true; id: string } | Fail>;
  /** Adres podglądu pliku (null, gdy pliku nie da się pokazać, np. wzorzec albo plik z innej karty w piaskownicy). */
  fileUrl?: (id: string) => string | null;
};

export type ContentHome = { scenarios: (ContentScenarioSummary & { status: "new" | "draft" | "published"; pct: number | null; points: number | null })[] };
