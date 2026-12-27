/** Etykiety Reddit Ads Manager w symulatorze: po angielsku, jak w panelu (Reddit nie ma polskiej wersji). */
import { short } from "@/lib/ads/format";
import type { Vars } from "@/lib/ads/i18n";
import type { PlatformDef, ResultKind } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import type { Delivery } from "@/lib/ads/simulate";

/** Kolumna „Delivery”. */
export const RD_DELIVERY: Record<Delivery, string> = {
  active: "Active",
  learning: "Learning",
  learning_limited: "Learning limited",
  rejected: "Rejected",
  off: "Paused",
  not_delivering: "Not delivering",
  completed: "Completed",
  scheduled: "Scheduled",
  limited_audience: "Active · small audience",
  limited_bid: "Limited by bid",
};

/** Funkcja przekładu z useTx() (polski tekst = klucz, lib/ads/i18n). */
export type T = (pl: string, vars?: Vars) => string;

/** Krótkie objaśnienie statusu w języku gracza (w dymku przy statusie). */
export function rdDeliveryHelp(t: T, d: Delivery): string {
  switch (d) {
    case "active":
      return t("Emituje się normalnie.");
    case "learning":
      return t("Faza nauki: system zbiera dane (ok. 50 zdarzeń w 7 dni). Koszty są wyższe i niestabilne.");
    case "learning_limited":
      return t("Za mało zdarzeń, żeby wyjść z fazy nauki: za mały budżet albo za wąska grupa.");
    case "rejected":
      return t("Reklama odrzucona w weryfikacji: zobacz uwagi pod tabelą.");
    case "off":
      return t("Wyłączone (wstrzymane).");
    case "not_delivering":
      return t("Nic się nie wyświetla: sprawdź daty, budżet i reklamy.");
    case "completed":
      return t("Zakończone: minęła data końca.");
    case "scheduled":
      return t("Zaplanowane: data startu jeszcze nie nadeszła.");
    case "limited_bid":
      return t("Limit kosztu albo stawka jest za niska: reklama przegrywa aukcje i prawie nie wydaje budżetu.");
    case "limited_audience":
      return t("Emituje się, ale grupa jest mała: częstotliwość rośnie, reklama szybciej się męczy.");
  }
}

/** Kolumny tabeli kampanii: etykiety po angielsku jak w panelu, objaśnienia po polsku (na ekranie przez t(tip); klucze w lib/ads/i18n/keys-reddit.ts). */
export const RD_COLUMNS: { key: string; label: string; tip?: string }[] = [
  { key: "budget", label: "Budget" },
  { key: "spend", label: "Spend" },
  { key: "impressions", label: "Impressions" },
  { key: "ecpm", label: "eCPM", tip: "Efektywny koszt tysiąca wyświetleń (effective cost per mille)." },
  { key: "clicks", label: "Clicks" },
  { key: "ctr", label: "CTR", tip: "Współczynnik kliknięć: kliknięcia / wyświetlenia. Na Reddicie typowo 0,2–0,8%." },
  { key: "ecpc", label: "eCPC", tip: "Efektywny koszt kliknięcia (effective cost per click)." },
  { key: "results", label: "Results", tip: "To, pod co optymalizuje grupa reklam (np. Purchase). Bez piksela kolumna jest pusta, choć zakupy mogły być." },
  { key: "cpr", label: "Cost per result" },
  { key: "roas", label: "ROAS", tip: "Zwrot z wydatków na reklamę: wartość zakupów zmierzona przez piksel / wydatki." },
];

export const RD_DOT: Record<Delivery, string> = {
  active: "green",
  limited_audience: "green",
  limited_bid: "yellow",
  learning: "blue",
  learning_limited: "yellow",
  rejected: "red",
  off: "grey",
  not_delivering: "grey",
  completed: "grey",
  scheduled: "blue",
};

/** Co liczy kolumna „Results”. */
export function rdResultLabel(platform: PlatformDef, kind: ResultKind | null, event: string): string {
  switch (kind) {
    case "conversion":
    case "value":
      return event ? labelOf(platform.events, event) : "Conversions";
    case "lpv":
      return "Landing Page Visits";
    case "link_click":
      return "Clicks";
    case "reach":
      return "Reach";
    case "impressions":
      return "Impressions";
    case "thruplay":
      return "6-second video views";
    case "lead":
      return "Leads";
    case "install":
      return "App installs";
    default:
      return "Results";
  }
}

/** „1,4 mln” → zapis członków jak w wyszukiwarce społeczności. */
export function members(n: number): string {
  return short(n);
}

/** Nazwa domeny do paska linku w poście („klawiszlab.pl”). */
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
