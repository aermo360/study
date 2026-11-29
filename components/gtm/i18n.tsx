"use client";

import { useCallback } from "react";
import { useLang } from "@/components/game/lang-context";
import { gtx, type Lang, type Vars } from "@/lib/gtm/i18n";

/** Język symulatora GTM: ten sam co w grze (LangProvider); bez providera polski. */
export function useGtmLang(): Lang {
  return useLang().lang;
}

/** Funkcja t: polski tekst (ze zmiennymi w klamrach) w języku ucznia. Literały sprawdza lib/gtm/i18n/i18n.test.ts. */
export function useGt(): (pl: string, vars?: Vars) => string {
  const lang = useGtmLang();
  return useCallback((pl: string, vars?: Vars) => gtx(lang, pl, vars), [lang]);
}
