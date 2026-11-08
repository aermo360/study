"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { localizeMeta, type PackMetaTr } from "@/lib/game/i18n/content";
import { packMeta } from "@/lib/game/packs";
import { META_TR } from "@/lib/game/packs/i18n";
import type { PackMeta } from "@/lib/game/packs/types";
import { LangProvider, useLang } from "./lang-context";

/** Paczka gry bieżącej sesji (światy, mapy, przypominajki, logo) dla komponentów gry, w języku gracza. */
const PackContext = createContext<PackMeta>(packMeta("html"));

function LocalizedPack({ packId, children }: { packId: string; children: ReactNode }) {
  const { lang } = useLang();
  const base = packMeta(packId);
  const [loaded, setLoaded] = useState<{ key: string; tr: PackMetaTr } | null>(null);
  const key = `${base.id}:${lang}`;
  useEffect(() => {
    if (lang === "pl") return;
    const load = META_TR[base.id]?.[lang];
    if (!load) return;
    let alive = true;
    load()
      .then((tr) => alive && setLoaded({ key, tr }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [base.id, lang, key]);
  const value = useMemo(() => (lang !== "pl" && loaded?.key === key ? localizeMeta(base, loaded.tr) : base), [base, lang, loaded, key]);
  return <PackContext.Provider value={value}>{children}</PackContext.Provider>;
}

/**
 * Paczka + język. `code` i `lang` podaje gra (gracz już dołączył); ekran dołączania podaje tylko paczkę.
 * Języki ogranicza paczka: gra bez przekładu jest zawsze po polsku.
 */
export function PackProvider({ packId, code, lang, children }: { packId: string; code?: string; lang?: string; children: ReactNode }) {
  return (
    <LangProvider code={code} initial={lang} available={packMeta(packId).languages}>
      <LocalizedPack packId={packId}>{children}</LocalizedPack>
    </LangProvider>
  );
}

export function usePack(): PackMeta {
  return useContext(PackContext);
}

/** Logo gry: „Bitwa o ” + wyróżnienie („<body>”, „TOP 1”). */
export function PackLogo({ className = "gra-logo" }: { className?: string }) {
  const pack = usePack();
  return (
    <span className={className}>
      {pack.logo[0]}
      <code>{pack.logo[1]}</code>
    </span>
  );
}
