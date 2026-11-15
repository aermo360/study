/**
 * Tłumaczenie symulatora kampanii i „Wojny agencji” (UA, RU). Polski tekst z kodu jest kluczem, przekłady są
 * w słownikach per obszar (lib/ads/i18n/<obszar>.ts), a brak przekładu daje polski. Ten sam mechanizm co gra
 * (lib/game/i18n/ui.ts), ale osobny słownik i osobny test (i18n.test.ts), żeby symulator nie mieszał się z grą.
 *
 * Symulator i piaskownica są po polsku (nie podają języka); po ukraińsku i rosyjsku działa „Wojna agencji”.
 * Dane rynku zostają po polsku (kampanie są na polski rynek): frazy wyszukiwania, teksty reklam, kwoty w zł.
 */
import { fill, isLang, type Lang, type Vars } from "@/lib/game/i18n";
import { DICT } from "./dict";

export type { Lang, Vars };
export { isLang };

/** Przekład tekstu (polski = klucz) ze zmiennymi `{x}`. */
export function tx(lang: Lang | undefined, pl: string, vars?: Vars): string {
  const text = !lang || lang === "pl" ? pl : (DICT[lang][pl] ?? pl);
  return fill(text, vars);
}

/** Forma liczebnika: polski, ukraiński i rosyjski mają trzy (1 / 2–4 / 5+, z wyjątkiem 12–14). */
export function pluralForm(lang: Lang | undefined, n: number): "one" | "few" | "many" {
  const abs = Math.abs(Math.trunc(n));
  const last = abs % 10;
  const teen = abs % 100 >= 12 && abs % 100 <= 14;
  if (!lang || lang === "pl") return abs === 1 ? "one" : last >= 2 && last <= 4 && !teen ? "few" : "many";
  if (last === 1 && abs % 100 !== 11) return "one";
  return last >= 2 && last <= 4 && !teen ? "few" : "many";
}

/**
 * Liczba z rzeczownikiem: trzy formy polskie (1, 2–4, 5+) ze zmienną {n}, np. „{n} miejsce / miejsca / miejsc”.
 * Każda forma to osobny klucz słownika (przekład dostaje swoje trzy formy).
 */
export function plural(lang: Lang | undefined, n: number, one: string, few: string, many: string): string {
  const form = pluralForm(lang, n);
  return tx(lang, form === "one" ? one : form === "few" ? few : many, { n });
}

const LOCALE: Record<Lang, string> = { pl: "pl-PL", uk: "uk-UA", ru: "ru-RU" };

/** Kwota w złotych (rynek polski) zapisana liczbami w zwyczaju języka. */
export function zl(lang: Lang | undefined, n: number): string {
  return `${Math.round(n).toLocaleString(LOCALE[lang ?? "pl"])} zł`;
}

/** Liczba w zwyczaju języka. */
export function num(lang: Lang | undefined, n: number, digits = 0): string {
  return n.toLocaleString(LOCALE[lang ?? "pl"], { maximumFractionDigits: digits });
}
