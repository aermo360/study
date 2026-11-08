/**
 * Tłumaczenie interfejsu gry (przyciski, komunikaty, feed). Klucz = polski tekst z kodu, przekazany
 * do `t` (komponenty, hook useT) albo `tr` (serwer, z językiem gracza); zmienne jako {nazwa}.
 * Test lib/game/i18n/ui.test.ts pilnuje, żeby każdy taki tekst miał przekład UA i RU.
 */
import { fill, type Lang, type Vars } from "./index";
import { RU } from "./ui-ru";
import { UK } from "./ui-uk";

const DICT: Record<Exclude<Lang, "pl">, Record<string, string>> = { uk: UK, ru: RU };

export function tr(lang: Lang, pl: string, vars?: Vars): string {
  const text = lang === "pl" ? pl : (DICT[lang][pl] ?? pl);
  return fill(text, vars);
}

export function dictionary(lang: Exclude<Lang, "pl">): Record<string, string> {
  return DICT[lang];
}
