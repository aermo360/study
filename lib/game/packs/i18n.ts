/**
 * Przekłady paczek dla przeglądarki (światy, mapy, przypominajki). Ładowane na żądanie: gracz po polsku
 * nie pobiera ukraińskich i rosyjskich map.
 */
import type { Lang } from "../i18n";
import type { PackMetaTr } from "../i18n/content";
import type { PackId } from "./types";

type Loader = () => Promise<PackMetaTr>;

export const META_TR: Partial<Record<PackId, Partial<Record<Exclude<Lang, "pl">, Loader>>>> = {
  seo: {
    uk: () => import("../seo/i18n/uk/meta").then((m) => m.SEO_META_UK),
    ru: () => import("../seo/i18n/ru/meta").then((m) => m.SEO_META_RU),
  },
  agencje: {
    uk: () => import("./agencje-i18n").then((m) => m.AGENCJE_META_UK),
    ru: () => import("./agencje-i18n").then((m) => m.AGENCJE_META_RU),
  },
  gtm: {
    uk: () => import("./gtm-i18n").then((m) => m.GTM_META_UK),
    ru: () => import("./gtm-i18n").then((m) => m.GTM_META_RU),
  },
};
