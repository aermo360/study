/**
 * Nazwy miast w briefach po ukraińsku i rosyjsku. Polskie formy (dopełniacz „Łodzi”, miejscownik „w Łodzi”) są
 * w scenariuszach i służą tylko polskiej treści; przekład dostaje miasto jako zmienną w formie swojego języka.
 * Adresy („ul. Ruska 12”), frazy wyszukiwania i teksty reklam zostają po polsku: kampanie są na polski rynek.
 */
import type { Lang } from "../i18n";

/** nom = „Вроцлав”, gen = „Вроцлава” (np. „poza …”), loc = „у Вроцлаві” / „во Вроцлаве” (z przyimkiem). */
export type CityForms = { nom: string; gen: string; loc: string };

const CITIES: Record<string, Record<"uk" | "ru", CityForms>> = {
  "PL-WRO": { uk: { nom: "Вроцлав", gen: "Вроцлава", loc: "у Вроцлаві" }, ru: { nom: "Вроцлав", gen: "Вроцлава", loc: "во Вроцлаве" } },
  "PL-KRK": { uk: { nom: "Краків", gen: "Кракова", loc: "у Кракові" }, ru: { nom: "Краков", gen: "Кракова", loc: "в Кракове" } },
  "PL-POZ": { uk: { nom: "Познань", gen: "Познані", loc: "у Познані" }, ru: { nom: "Познань", gen: "Познани", loc: "в Познани" } },
  "PL-LDZ": { uk: { nom: "Лодзь", gen: "Лодзі", loc: "у Лодзі" }, ru: { nom: "Лодзь", gen: "Лодзи", loc: "в Лодзи" } },
  "PL-KAT": { uk: { nom: "Катовиці", gen: "Катовиць", loc: "у Катовицях" }, ru: { nom: "Катовице", gen: "Катовице", loc: "в Катовице" } },
  "PL-GDA": { uk: { nom: "Гданськ", gen: "Гданська", loc: "у Гданську" }, ru: { nom: "Гданьск", gen: "Гданьска", loc: "в Гданьске" } },
  "PL-WAW": { uk: { nom: "Варшава", gen: "Варшави", loc: "у Варшаві" }, ru: { nom: "Варшава", gen: "Варшавы", loc: "в Варшаве" } },
};

/** Formy miasta w języku gracza; po polsku (i dla nieznanego miasta) zwraca polskie formy ze scenariusza. */
export function cityForms(lang: Lang | undefined, id: string, pl: CityForms): CityForms {
  if (!lang || lang === "pl") return pl;
  return CITIES[id]?.[lang] ?? pl;
}

/** Punkty orientacyjne obok kawiarni (polski dopełniacz po „blisko”) w dopełniaczu przekładu („неподалік …”, „недалеко от …”). */
const LANDMARKS: Record<string, Record<"uk" | "ru", string>> = {
  Rynku: { uk: "Ринку", ru: "Рынка" },
  Kazimierza: { uk: "Казимежа", ru: "Казимежа" },
  "Starego Browaru": { uk: "Старого Бровару", ru: "Старого Бровара" },
};

export function landmark(lang: Lang | undefined, pl: string): string {
  if (!lang || lang === "pl") return pl;
  return LANDMARKS[pl]?.[lang] ?? pl;
}
