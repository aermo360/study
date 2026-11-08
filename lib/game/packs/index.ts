/** Paczki gier dostępne w aplikacji (bez zadań: te są w packs/tasks.ts, tylko na serwerze). */
import { htmlPack } from "./html";
import { seoPack } from "./seo";
import { PACK_IDS, type PackId, type PackMeta } from "./types";

export const PACKS: Partial<Record<PackId, PackMeta>> = { html: htmlPack, seo: seoPack };

export function isPackId(id: string): id is PackId {
  return (PACK_IDS as readonly string[]).includes(id);
}

/** Paczka sesji; nieznana albo jeszcze niegotowa → gra HTML. */
export function packMeta(id: string | null | undefined): PackMeta {
  return (id && isPackId(id) && PACKS[id]) || htmlPack;
}

export function availablePacks(): PackMeta[] {
  return PACK_IDS.flatMap((id) => (PACKS[id] ? [PACKS[id]] : []));
}
