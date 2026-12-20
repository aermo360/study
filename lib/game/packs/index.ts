/** Paczki gier dostępne w aplikacji (bez zadań: te są w packs/tasks.ts, tylko na serwerze). */
import { abtestPack } from "./abtest";
import { adsPack } from "./ads";
import { agencjePack } from "./agencje";
import { autoPack } from "./auto";
import { clarityPack } from "./clarity";
import { contentPack } from "./content";
import { gtmPack } from "./gtm";
import { htmlPack } from "./html";
import { seoPack } from "./seo";
import { PACK_IDS, type PackId, type PackMeta } from "./types";

export const PACKS: Partial<Record<PackId, PackMeta>> = { html: htmlPack, seo: seoPack, ads: adsPack, agencje: agencjePack, gtm: gtmPack, auto: autoPack, content: contentPack, abtest: abtestPack, clarity: clarityPack };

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

/** Gry z zadaniami w światach (bez symulatorów): tylko je sprawdzają testy banku i map. */
export function questPacks(): PackMeta[] {
  return availablePacks().filter((p) => p.kind === "quest");
}
