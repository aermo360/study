/**
 * Klucze słownika obszaru „grade” pochodzące z danych: etykiety pozycji oceny zapisane w rubrykach (grade.ts,
 * grade-google.ts) jako tekst i tłumaczone przy ocenie przez tx(lang, check.label).
 */
import { checkLabels } from "../grade";

export function keys(): string[] {
  return checkLabels();
}
