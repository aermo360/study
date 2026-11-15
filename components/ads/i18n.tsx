"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { num as fmtNum, plural as pluralize, tx, zl as fmtZl, type Lang, type Vars } from "@/lib/ads/i18n";

/**
 * Język menedżerów reklam i gry agencji w przeglądarce. Bez providera: polski (symulator, piaskownica, panel).
 * „Wojna agencji” podaje język gracza (game_players.lang), który gracz zmienia przełącznikiem.
 */
const AdsLangContext = createContext<Lang>("pl");

export function AdsLangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <AdsLangContext.Provider value={lang}>{children}</AdsLangContext.Provider>;
}

export function useAdsLang(): Lang {
  return useContext(AdsLangContext);
}

/** Funkcja t: polski tekst (ze zmiennymi w klamrach) w języku gracza. Literały sprawdza lib/ads/i18n/i18n.test.ts. */
export function useTx(): (pl: string, vars?: Vars) => string {
  const lang = useAdsLang();
  return useCallback((pl: string, vars?: Vars) => tx(lang, pl, vars), [lang]);
}

/** Pomocniki zależne od języka: liczebniki, złotówki, liczby. */
export function useFmt() {
  const lang = useAdsLang();
  return {
    lang,
    plural: (n: number, one: string, few: string, many: string) => pluralize(lang, n, one, few, many),
    zl: (n: number) => fmtZl(lang, n),
    num: (n: number, digits = 0) => fmtNum(lang, n, digits),
  };
}
