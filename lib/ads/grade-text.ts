/** Drobne pomocniki tekstów oceny (grade.ts, grade-google.ts) w języku gracza. */
import { tx, type Lang } from "./i18n";

/** Cudzysłów w zwyczaju języka: „…” po polsku, «…» po ukraińsku i rosyjsku. */
export function quote(lang: Lang | undefined, x: string): string {
  return !lang || lang === "pl" ? `„${x}”` : `«${x}»`;
}

/** „a albo b albo c” w języku oceny (pusta lista = pusty tekst). */
export function orList(lang: Lang | undefined, xs: string[]): string {
  return xs.length ? xs.reduce((a, b) => tx(lang, "{a} albo {b}", { a, b })) : "";
}

/**
 * „Brak” wyboru (np. nie wybrano celu). Poza słownikiem, bo to krótkie słowo, które mogą mieć też inne obszary
 * interfejsu (a każdy klucz słownika może być tylko w jednym pliku).
 */
const NONE: Record<Lang, string> = { pl: "brak", uk: "немає", ru: "нет" };

export function none(lang: Lang | undefined): string {
  return NONE[lang ?? "pl"];
}
