"use client";

import { createContext, useContext, type ReactNode } from "react";
import { packMeta } from "@/lib/game/packs";
import type { PackMeta } from "@/lib/game/packs/types";

/** Paczka gry bieżącej sesji (światy, mapy, przypominajki, logo) dla komponentów gry. */
const PackContext = createContext<PackMeta>(packMeta("html"));

export function PackProvider({ packId, children }: { packId: string; children: ReactNode }) {
  return <PackContext.Provider value={packMeta(packId)}>{children}</PackContext.Provider>;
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
