"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setLanguage } from "@/app/gra/actions";
import { isLang, LANG_INFO, LANGS, langFromNavigator, type Lang, type Vars } from "@/lib/game/i18n";
import { tr } from "@/lib/game/i18n/ui";
import { store } from "@/lib/game/storage";

/**
 * Język interfejsu gry. Wybór gracza jest w localStorage (`gra-lang`), a w trakcie gry także na serwerze
 * (`game_players.lang`), bo serwer wysyła zadania i komunikaty już przetłumaczone.
 * `available` = języki gry (paczki); poza nimi zawsze polski.
 */
type LangState = { lang: Lang; available: readonly Lang[]; setLang: (l: Lang) => void };

const LangContext = createContext<LangState>({ lang: "pl", available: ["pl"], setLang: () => undefined });

export function LangProvider({
  code,
  initial,
  available = LANGS,
  children,
}: {
  /** Kod gry, gdy gracz już gra: zmiana języka idzie też na serwer. */
  code?: string;
  /** Język z serwera (gracz w trakcie gry); bez niego: localStorage albo język przeglądarki. */
  initial?: string;
  available?: readonly Lang[];
  children: ReactNode;
}) {
  const pick = useCallback((l: unknown): Lang => (isLang(l) && available.includes(l) ? l : "pl"), [available]);
  const [lang, setState] = useState<Lang>(() => pick(initial));
  // Bez języka z serwera: zapamiętany wybór albo język przeglądarki (po montażu, żeby nie psuć hydratacji).
  useEffect(() => {
    if (initial) return;
    const t = setTimeout(() => setState(pick(store.get("gra-lang") ?? langFromNavigator(navigator.languages ?? [navigator.language]))), 0);
    return () => clearTimeout(t);
  }, [initial, pick]);
  useEffect(() => {
    document.documentElement.lang = LANG_INFO[lang].html;
  }, [lang]);
  const setLang = useCallback(
    (l: Lang) => {
      const next = pick(l);
      setState(next);
      store.set("gra-lang", next);
      if (code) void setLanguage(code, next).catch(() => undefined);
    },
    [code, pick],
  );
  const value = useMemo(() => ({ lang, available, setLang }), [lang, available, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  return useContext(LangContext);
}

/** Hook tłumaczenia: polski tekst (ze zmiennymi {x}) → tekst w języku gracza (lib/game/i18n/ui.ts). */
export function useT(): (pl: string, vars?: Vars) => string {
  const { lang } = useLang();
  return useCallback((pl: string, vars?: Vars) => tr(lang, pl, vars), [lang]);
}

/** Przełącznik PL / UA / RU. Niewidoczny, gdy gra ma jeden język. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, available, setLang } = useLang();
  if (available.length < 2) return null;
  return (
    <div className={`gra-lang ${className}`} role="group" aria-label="Język / Мова / Язык">
      {available.map((l) => (
        <button key={l} type="button" className={`gra-lang__btn ${l === lang ? "is-on" : ""}`} aria-pressed={l === lang} title={LANG_INFO[l].name} onClick={() => setLang(l)}>
          {LANG_INFO[l].label}
        </button>
      ))}
    </div>
  );
}
