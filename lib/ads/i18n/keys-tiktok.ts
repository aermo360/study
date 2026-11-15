/**
 * Klucze słownika obszaru „tiktok” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 */
import { TT_COLUMNS } from "@/components/ads/tiktok/labels";
import { PLACEMENT_HELP, tiktokPlatform as p } from "../platforms/tiktok";

export function keys(): string[] {
  const options = [...p.ctas, ...p.bidStrategies, ...p.specialCategories, ...p.events].flatMap((o) => [o.label, o.help ?? ""]);
  const objectives = p.objectives.flatMap((o) => [
    o.label,
    o.help,
    ...o.goodFor,
    ...o.locations.flatMap((l) => [l.label, l.help, ...l.goals.flatMap((g) => [g.label, g.help])]),
  ]);
  const all = [...objectives, ...options, ...Object.values(PLACEMENT_HELP), p.levels.campaign, p.levels.adSet, p.levels.ad, ...TT_COLUMNS.map((c) => c.label)];
  return [...new Set(all.filter(Boolean))];
}
