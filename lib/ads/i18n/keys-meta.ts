/**
 * Klucze słownika obszaru „meta” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 *
 * Meta: nazwy poziomów, cele kampanii z opisem i „Dobre do”, lokalizacje konwersji i cele skuteczności (z opisami),
 * umiejscowienia i ich grupy, wezwania do działania, strategie stawek, kategorie specjalne i zdarzenia.
 */
import { metaPlatform } from "../platforms/meta";

export function keys(): string[] {
  const p = metaPlatform;
  const all = [
    ...Object.values(p.levels),
    ...p.objectives.flatMap((o) => [o.label, o.help, ...o.goodFor, ...o.locations.flatMap((l) => [l.label, l.help, ...l.goals.flatMap((g) => [g.label, g.help])])]),
    ...p.placements.flatMap((x) => [x.label, x.group]),
    ...[...p.ctas, ...p.bidStrategies, ...p.specialCategories, ...p.events].flatMap((o) => [o.label, o.help ?? ""]),
  ];
  return [...new Set(all)].filter(Boolean);
}
