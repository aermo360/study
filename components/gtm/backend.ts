import { gtmOpen, gtmProgress, gtmPublish, gtmReset, gtmSave } from "@/app/gra/gtm-actions";
import type { GtmBackend } from "@/lib/gtm/api-types";

/** Ostatnia znana wersja szkicu każdego zadania w tej karcie. Publikacja ją wysyła, żeby stara karta nie nadpisała nowszej pracy. */
export type Revisions = { get: (id: string) => number; set: (id: string, revision: number) => void };

export function createRevisions(): Revisions {
  const seen = new Map<string, number>();
  return { get: (id) => seen.get(id) ?? -1, set: (id, revision) => void seen.set(id, revision) };
}

export function gameGtmBackend(code: string, player: string, revisions: Revisions): GtmBackend {
  return {
    localKey: `${code}:${player}`,
    open: (id) => gtmOpen(code, id),
    save: async (id, revision, draft) => {
      const r = await gtmSave(code, id, revision, draft);
      if ("revision" in r) revisions.set(id, r.revision);
      return r;
    },
    publish: async (id, draft, meta) => {
      const r = await gtmPublish(code, id, draft, meta, revisions.get(id));
      if (r.ok) revisions.set(id, r.revision);
      return r;
    },
    reset: (id) => gtmReset(code, id),
    progress: (id, draft) => gtmProgress(code, id, draft),
  };
}
