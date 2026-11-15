/**
 * Klucze słownika obszaru „google” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 *
 * Google Ads (sieć wyszukiwania): cele, typy kampanii, strategie, cele konwersji, języki, segmenty, nagłówki
 * rozszerzenia informacji, dni harmonogramu, siła reklamy, typy dopasowania i składowe Wyniku jakości.
 */
import { MATCH_LABEL } from "../keywords";
import { AUDIENCES, CAMPAIGN_TYPES, CONVERSION_GOALS, DAYS, FOCUS, googlePlatform, LANGUAGES, SNIPPET_HEADERS, STRENGTH_LABEL } from "../platforms/google";
import { LEVEL_LABEL } from "../search";

export function keys(): string[] {
  const objectives = googlePlatform.objectives.flatMap((o) => [
    o.label,
    o.help,
    ...(o.goodFor ?? []),
    ...o.locations.flatMap((l) => [l.label, l.help, ...l.goals.flatMap((g) => [g.label, g.help])]),
  ]);
  return [
    ...objectives,
    ...CAMPAIGN_TYPES.flatMap((t) => [t.label, t.help]),
    ...FOCUS.flatMap((f) => [f.label, f.strategy, f.help, f.target ?? ""]),
    ...[...CONVERSION_GOALS, ...LANGUAGES, ...AUDIENCES].flatMap((o) => [o.label, o.help ?? ""]),
    ...SNIPPET_HEADERS,
    ...DAYS,
    ...Object.values(STRENGTH_LABEL),
    ...Object.values(MATCH_LABEL),
    ...Object.values(LEVEL_LABEL),
  ].filter(Boolean);
}
