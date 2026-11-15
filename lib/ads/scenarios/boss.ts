/**
 * Finał gry „Wojna agencji” (boss): wspólny budżet klienta dzielony przez drużynę na Meta, TikToka i Google.
 * Tylko serwer: `optimalSplit` to rozwiązanie (uczniowie mają je wywnioskować z briefu, a nie podejrzeć).
 *
 * Optymalny podział wynika z symulacji wzorcowych kampanii (test w ads.test.ts to pilnuje), a brief daje drużynie
 * dane, żeby do niego dojść: Google ma najtańsze rezerwacje (ok. 16 zł), ale popyt w wyszukiwarce jest ograniczony
 * (ok. 150 zł dziennie, czyli ok. 1050 zł na tydzień = 25% budżetu; więcej się nie wyda). Resztę najlepiej
 * wydać w Meta (rezerwacja ok. 55 zł). TikTok jest najdroższy (ok. 75 zł), więc dostaje tylko tyle, ile wymaga
 * platforma (80 zł dziennie = 560 zł, czyli ok. 15%). Podział po równo daje ok. 8% mniej zysku.
 */
import "server-only";
import type { PlatformId } from "../model";
import { TIKTOK_MIN_DAILY } from "../platforms/tiktok";
import type { Scenario } from "../scenario-types";
import { ZAMKNIECI, zamknieciGoogle, zamknieciMeta, zamknieciSharedBrief, zamknieciTikTok } from "./boss-zamknieci";
import type { Lang } from "../i18n";

export type BossPlatform = Extract<PlatformId, "meta" | "tiktok" | "google">;
export type BossSplit = Record<BossPlatform, number>;

const PLATFORMS: BossPlatform[] = ["meta", "tiktok", "google"];

export const BOSS = {
  id: "boss-zamknieci",
  title: "Zamknięci: otwarcie nowego pokoju (finał)",
  totalBudget: ZAMKNIECI.totalBudget,
  /** Ułamki budżetu (suma 1). Nigdy do przeglądarki. */
  optimalSplit: { meta: 0.6, tiktok: 0.15, google: 0.25 } satisfies BossSplit,
  scenarioIds: { meta: "boss-zamknieci-meta", tiktok: "boss-zamknieci-tiktok", google: "boss-zamknieci-google" } satisfies Record<BossPlatform, string>,
  /** Najmniejsza kwota na cały tydzień, przy której kampania przejdzie walidację platformy (TikTok: 80 zł dziennie). */
  minAmount: { meta: 5 * ZAMKNIECI.days, tiktok: TIKTOK_MIN_DAILY * ZAMKNIECI.days, google: 1 * ZAMKNIECI.days } satisfies BossSplit,
} as const;

/** Podział z dowolnych liczb (kwoty albo ułamki) na ułamki sumujące się do 1; ujemne i nieliczby = 0. */
export function normalizeSplit(split: Partial<BossSplit>): BossSplit {
  const raw = PLATFORMS.map((p) => {
    const v = split[p];
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum === 0) return { meta: 1 / 3, tiktok: 1 / 3, google: 1 / 3 };
  return { meta: raw[0] / sum, tiktok: raw[1] / sum, google: raw[2] / sum };
}

/**
 * Jak blisko optymalnego jest podział drużyny: 1 = optymalny, 0 = najgorszy możliwy (cały budżet w kanale,
 * któremu optymalnie należy się najmniej). Liczone z odległości (połowa sumy różnic udziałów), więc
 * przesunięcie 10% budżetu z dobrego kanału do złego zawsze kosztuje tyle samo. Podział może być w kwotach.
 */
export function splitScore(split: Partial<BossSplit>, optimal: BossSplit = BOSS.optimalSplit): number {
  const s = normalizeSplit(split);
  const o = normalizeSplit(optimal);
  const distance = PLATFORMS.reduce((a, p) => a + Math.abs(s[p] - o[p]), 0) / 2;
  const worst = 1 - Math.min(...PLATFORMS.map((p) => o[p]));
  if (worst <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - distance / worst));
}

/** Kwoty na tydzień dla każdego kanału z podziału drużyny (ułamki albo kwoty), zaokrąglone do złotówki. */
export function splitAmounts(split: Partial<BossSplit>, total: number = BOSS.totalBudget): BossSplit {
  const s = normalizeSplit(split);
  return { meta: Math.round(s.meta * total), tiktok: Math.round(s.tiktok * total), google: Math.round(s.google * total) };
}

/** Scenariusz kanału z kwotą przydzieloną przez drużynę (brief, budżet i wzorzec dostosowane do tej kwoty). */
export function bossScenario(platform: BossPlatform, amount: number, lang?: Lang): Scenario {
  return platform === "meta" ? zamknieciMeta(amount, lang) : platform === "tiktok" ? zamknieciTikTok(amount, lang) : zamknieciGoogle(amount, lang);
}

/**
 * Brief finału wspólny dla całej drużyny (ekran podziału budżetu), w języku gracza: akapity i fakty bez kwoty
 * kanału i bez pozycji budżetu (łączny budżet to BOSS.totalBudget, kwoty kanałów ustala podział).
 */
export function bossSharedBrief(lang?: Lang): { paragraphs: string[]; facts: { label: string; value: string }[] } {
  return zamknieciSharedBrief(lang);
}

/** Kanały, którym drużyna dała mniej niż minimum platformy (kampanii nie da się opublikować). */
export function belowMinimum(amounts: BossSplit): BossPlatform[] {
  return PLATFORMS.filter((p) => amounts[p] < BOSS.minAmount[p]);
}
