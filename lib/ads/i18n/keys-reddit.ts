/**
 * Klucze słownika obszaru „reddit” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 *
 * Reddit: etykiety pól są po angielsku jak w panelu (bez przekładu), więc tu są tylko polskie objaśnienia:
 * opisy celów i „Dobre do”, opisy lokalizacji konwersji i celów optymalizacji, strategii stawek, umiejscowień,
 * dymki kolumn tabeli, opisy społeczności (wyszukiwarka subredditów) i nazwy poziomów.
 */
import { RD_COLUMNS } from "@/components/ads/reddit/labels";
import { COMMUNITIES } from "../communities";
import { REDDIT_PLACEMENT_HELP, redditPlatform as p } from "../platforms/reddit";

export function keys(): string[] {
  const all = [
    ...Object.values(p.levels),
    ...p.objectives.flatMap((o) => [o.help, ...o.goodFor, ...o.locations.flatMap((l) => [l.help, ...l.goals.map((g) => g.help)])]),
    ...p.bidStrategies.map((b) => b.help ?? ""),
    ...Object.values(REDDIT_PLACEMENT_HELP),
    ...RD_COLUMNS.map((c) => c.tip ?? ""),
    ...COMMUNITIES.map((c) => c.about),
  ];
  return [...new Set(all)].filter(Boolean);
}
