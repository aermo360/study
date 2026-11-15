/**
 * Katalog zdarzeń rynkowych do gier (np. „Wojna agencji”): dane, bez logiki. Każde zdarzenie zmienia warunki
 * aukcji dla kampanii opublikowanych, gdy jest aktywne (`mods` przekazujemy do simulateFor / roundsFor / resultsView).
 * Bez „server-only”: tytuły, opisy i podpowiedzi można pokazać uczniom.
 */
import type { MarketMods } from "./market";

export type MarketEventId = "black-friday" | "google-bidding-war" | "moderation-raid" | "vertical-trend";

export type MarketEvent = {
  id: MarketEventId;
  title: string;
  /** Jedno zdanie dla uczniów: co się dzieje na rynku. */
  description: string;
  /** Krótka podpowiedź: co zrobić w kampanii. */
  hint: string;
  mods: MarketMods;
};

export const MARKET_EVENTS: readonly MarketEvent[] = [
  {
    id: "black-friday",
    title: "Black Friday",
    description: "Wszyscy reklamodawcy walczą o uwagę w feedzie, więc wyświetlenia na Meta i TikToku drożeją, ale ludzie kupują chętniej niż zwykle.",
    hint: "Licz koszt zakupu, nie CPM: kieruj na konwersje, daj mocną ofertę w tekście i nie tnij budżetu tylko dlatego, że wzrósł CPM.",
    mods: { cpm: 1.35, cvr: 1.25, platforms: ["meta", "tiktok"] },
  },
  {
    id: "google-bidding-war",
    title: "Wojna stawek w Google",
    description: "Konkurencja podniosła stawki w wyszukiwarce, więc kliknięcia w Google Ads drożeją, a z niską stawką maksymalną tracisz udział w wyświetleniach.",
    hint: "Popraw Wynik jakości (trafne nagłówki, dobra podstrona), wyklucz hasła bez wartości i przenieś budżet na zapytania z intencją zakupu.",
    mods: { cpc: 1.4, platforms: ["google"] },
  },
  {
    id: "moderation-raid",
    title: "Nalot moderacji",
    description: "Platformy zaostrzają weryfikację reklam: odrzucają obietnice typu „gwarantujemy”, „100%”, „najlepszy w Polsce” bez źródła i „za darmo”, gdy oferta nie jest darmowa.",
    hint: "Przeczytaj teksty jeszcze raz: zamiast obietnic i stopnia najwyższego podaj konkret (cenę, czas dostawy, liczbę opinii).",
    mods: { strictPolicy: true },
  },
  {
    id: "vertical-trend",
    title: "Moda na pion",
    description: "Odbiorcy przewijają głównie pionowe wideo, więc kreacje 9:16 są klikane częściej, a kwadratowe 1:1 rzadziej.",
    hint: "Postaw na kreacje 9:16 w Reels, Stories i na TikToku, a kwadraty zostaw tylko tam, gdzie pionu nie ma.",
    mods: { vertical: 1.2, square: 0.8 },
  },
];

export function marketEvent(id: string): MarketEvent | undefined {
  return MARKET_EVENTS.find((e) => e.id === id);
}

/** Modyfikatory dla listy aktywnych zdarzeń (nieznane id pomijamy); wynik można podać jako `market`. */
export function marketOf(ids: readonly string[]): MarketMods[] {
  return ids.flatMap((id) => marketEvent(id)?.mods ?? []);
}
