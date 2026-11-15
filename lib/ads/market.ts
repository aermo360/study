/**
 * Modyfikatory rynku: zdarzenia, które w grze zmieniają warunki aukcji na czas rundy (Black Friday, wojna stawek…).
 * Symulator przyjmuje je opcjonalnie; bez nich (albo z neutralnymi wartościami) liczy dokładnie to samo co wcześniej.
 * Czyste funkcje, bez zależności od serwera: katalog zdarzeń jest w market-events.ts.
 */
import type { Aspect, PlatformId } from "./model";

/**
 * Zmiana warunków rynku. Wszystkie mnożniki domyślnie 1.
 * - `cpm`: koszt tysiąca wyświetleń w feedzie (Meta, TikTok); w Google koszt ruchu z sieci reklamowej.
 * - `cpc`: poziom stawek konkurencji w aukcji Google (rośnie ranking konkurentów i ich koszt kliknięcia).
 * - `ctr`, `cvr`: klikalność reklam i konwersja z wejścia na stronę.
 * - `vertical`, `square`: dodatkowy mnożnik CTR kreacji pionowych (9:16) i kwadratowych (1:1).
 * - `strictPolicy`: zaostrzona weryfikacja tekstów (patrz policy.ts, reguły „strict_*”).
 * - `platforms`: których platform dotyczy zdarzenie (brak = wszystkich).
 */
export type MarketMods = {
  cpm?: number;
  cpc?: number;
  ctr?: number;
  cvr?: number;
  vertical?: number;
  square?: number;
  strictPolicy?: boolean;
  platforms?: PlatformId[];
};

/** Rynek podany symulatorowi: jedno zdarzenie albo kilka naraz (mnożniki się mnożą). */
export type MarketInput = MarketMods | readonly MarketMods[];

/** Efektywne mnożniki dla jednej platformy (po uwzględnieniu `platforms` i złożeniu zdarzeń). */
export type MarketEffect = {
  cpm: number;
  cpc: number;
  ctr: number;
  cvr: number;
  vertical: number;
  square: number;
  strictPolicy: boolean;
};

export const NEUTRAL_MARKET: Readonly<MarketEffect> = Object.freeze({ cpm: 1, cpc: 1, ctr: 1, cvr: 1, vertical: 1, square: 1, strictPolicy: false });

/** Mnożnik z danych zdarzenia: brak, zero, liczba ujemna albo nieskończoność = bez zmian. */
const factor = (x: number | undefined): number => (x !== undefined && Number.isFinite(x) && x > 0 ? x : 1);

const listOf = (m: MarketInput | undefined): readonly MarketMods[] => (m === undefined ? [] : Array.isArray(m) ? m : [m as MarketMods]);

/** Efektywne mnożniki rynku dla platformy. Bez rynku: same jedynki (i `strictPolicy` = false). */
export function marketFor(mods: MarketInput | undefined, platform: PlatformId): MarketEffect {
  const out: MarketEffect = { ...NEUTRAL_MARKET };
  for (const m of listOf(mods)) {
    if (m.platforms && !m.platforms.includes(platform)) continue;
    out.cpm *= factor(m.cpm);
    out.cpc *= factor(m.cpc);
    out.ctr *= factor(m.ctr);
    out.cvr *= factor(m.cvr);
    out.vertical *= factor(m.vertical);
    out.square *= factor(m.square);
    out.strictPolicy ||= !!m.strictPolicy;
  }
  return out;
}

/** Czy rynek niczego nie zmienia (wtedy silnik idzie dokładnie starą ścieżką). */
export function isNeutral(e: MarketEffect): boolean {
  return e.cpm === 1 && e.cpc === 1 && e.ctr === 1 && e.cvr === 1 && e.vertical === 1 && e.square === 1 && !e.strictPolicy;
}

/** Mnożnik CTR za proporcje kreacji: 9:16 → `vertical`, 1:1 → `square`, inne → 1. Karuzela: średnia kart. */
export function aspectCtr(e: MarketEffect, aspects: Aspect[]): number {
  if ((e.vertical === 1 && e.square === 1) || aspects.length === 0) return 1;
  const per = aspects.map((a) => (a === "9:16" ? e.vertical : a === "1:1" ? e.square : 1));
  return per.reduce((a, b) => a + b, 0) / per.length;
}
