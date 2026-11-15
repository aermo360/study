/**
 * Klucze słownika obszaru „content” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 *
 * Dane rynku (lib/ads/geo.ts) i biblioteka kreacji zostają po polsku; komponenty tłumaczą je przy wyświetlaniu:
 * lokalizacje (`label` bez adresów, które zostają po polsku, i `hint`), zainteresowania (`label`, `path`),
 * języki odbiorców (`label`) i opisy kreacji (`alt`; nazwy plików i napisy na kreacjach to materiał reklamowy, po polsku).
 */
import { CREATIVES } from "../creatives/library";
import { GEOS, INTERESTS, LANGUAGES } from "../geo";

export function keys(): string[] {
  return [
    ...GEOS.flatMap((g) => (g.kind === "address" ? [g.hint] : [g.label, g.hint])),
    ...INTERESTS.flatMap((i) => [i.label, i.path]),
    ...LANGUAGES.map((l) => l.label),
    ...CREATIVES.map((c) => c.alt),
  ];
}
