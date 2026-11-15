/** Etykiety Reddit Ads Manager w symulatorze: po angielsku, jak w panelu (Reddit nie ma polskiej wersji). */
import { short } from "@/lib/ads/format";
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
};

/** Krótkie polskie objaśnienie statusu (w dymku przy statusie). */
export const RD_DELIVERY_HELP: Record<Delivery, string> = {
  active: "Emituje się normalnie.",
  learning: "Faza nauki: system zbiera dane (ok. 50 zdarzeń w 7 dni). Koszty są wyższe i niestabilne.",
  learning_limited: "Za mało zdarzeń, żeby wyjść z fazy nauki: za mały budżet albo za wąska grupa.",
  rejected: "Reklama odrzucona w weryfikacji: zobacz uwagi pod tabelą.",
  off: "Wyłączone (wstrzymane).",
  not_delivering: "Nic się nie wyświetla: sprawdź daty, budżet i reklamy.",
  completed: "Zakończone: minęła data końca.",
  scheduled: "Zaplanowane: data startu jeszcze nie nadeszła.",
  limited_audience: "Emituje się, ale grupa jest mała: częstotliwość rośnie, reklama szybciej się męczy.",
};

export const RD_DOT: Record<Delivery, string> = {
  active: "green",
  limited_audience: "green",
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
      return "Landing page views";
    case "link_click":
      return "Clicks";
    case "reach":
      return "Reach";
    case "impressions":
      return "Impressions";
    case "thruplay":
      return "Video views";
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
