/**
 * Klucze słownika obszaru „common” pochodzące z danych (np. etykiety opcji platformy, nazwy miast i zainteresowań),
 * tłumaczone w kodzie przez tx(lang, dane.pole) albo t(dane.pole). Zwracaj każdy tekst, który tak trafia na ekran.
 *
 * Wspólne dla menedżerów reklam: etykieta wielkości grupy odbiorców (estimate.ts, `t(est.label)`) i stan
 * dostarczania w tabeli kampanii (simulate.ts, `t(DELIVERY_LABEL[…])`).
 */
import type { AudienceEstimate } from "../estimate";
import { DELIVERY_LABEL } from "../simulate";

const AUDIENCE_LABELS: AudienceEstimate["label"][] = ["Konkretna", "Wąska", "Szeroka", "Bardzo szeroka"];

export function keys(): string[] {
  return [...AUDIENCE_LABELS, ...Object.values(DELIVERY_LABEL)];
}
