/** Etykiety TikTok Ads Manager w symulatorze (tłumaczenia z angielskiego, do potwierdzenia na koncie). */
import type { PlatformDef, ResultKind } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import type { Delivery } from "@/lib/ads/simulate";

/** Stan w kolumnie „Stan” (kampania, grupa reklam i reklama są rodzaju żeńskiego). */
export const TT_DELIVERY: Record<Delivery, string> = {
  active: "Aktywna",
  learning: "W fazie nauki",
  learning_limited: "Ograniczona faza nauki",
  rejected: "Odrzucona",
  off: "Wyłączona",
  not_delivering: "Nie wyświetla się",
  completed: "Zakończona",
  scheduled: "Nie rozpoczęła się",
  limited_audience: "Aktywna · mała grupa odbiorców",
};

export const TT_DOT: Record<Delivery, string> = {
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

/** Co liczy kolumna „Wyniki” (nazwy jak w raportach TikToka). */
export function ttResultLabel(platform: PlatformDef, kind: ResultKind | null, event: string): string {
  switch (kind) {
    case "conversion":
      return event ? labelOf(platform.events, event) : "Konwersje";
    case "value":
      return "Ukończona płatność (wartość)";
    case "lpv":
      return "Wyświetlenia strony docelowej";
    case "link_click":
      return "Kliknięcia (miejsce docelowe)";
    case "reach":
      return "Zasięg";
    case "thruplay":
      return "Wyświetlenia wideo 6 s";
    case "engagement":
      return "Obserwujący i wizyty w profilu";
    case "lead":
      return "Kontakty";
    case "install":
      return "Instalacje aplikacji";
    default:
      return "Wyniki";
  }
}

/** Pasma wieku z kreatora TikToka; 55+ zapisujemy jako 55–65 („65” = bez górnej granicy). */
export const AGE_BANDS: { min: number; max: number; label: string }[] = [
  { min: 13, max: 17, label: "13–17" },
  { min: 18, max: 24, label: "18–24" },
  { min: 25, max: 34, label: "25–34" },
  { min: 35, max: 44, label: "35–44" },
  { min: 45, max: 54, label: "45–54" },
  { min: 55, max: 65, label: "55+" },
];

export const DAYS = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"];

export function slugHandle(name: string): string {
  return `@${name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9.]+/g, "")}`;
}
