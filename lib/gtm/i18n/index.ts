/**
 * Przekład symulatora Menedżera tagów (UA, RU). Polski tekst z kodu jest kluczem, przekłady są w uk.ts i ru.ts;
 * brak przekładu daje polski. Ten sam mechanizm co symulator reklam (lib/ads/i18n), osobny słownik i test.
 *
 * Strony sklepów (Szprycha, Lumi) zostają po polsku: to polskie sklepy, a teksty na stronie (np. tekst kliknięcia)
 * biorą udział w regułach i ocenie. Nazwy zdarzeń, parametrów i zmiennych wbudowanych GTM też się nie tłumaczą.
 */
import { fill, isLang, type Lang, type Vars } from "@/lib/game/i18n";
import { RU } from "./ru";
import { UK } from "./uk";

export type { Lang, Vars };
export { isLang };

export const GTM_DICT: Record<"uk" | "ru", Record<string, string>> = { uk: UK, ru: RU };

/** Przekład tekstu (polski = klucz) ze zmiennymi `{x}`. */
export function gtx(lang: Lang | undefined, pl: string, vars?: Vars): string {
  const text = !lang || lang === "pl" ? pl : (GTM_DICT[lang]?.[pl] ?? pl);
  return fill(text, vars);
}
