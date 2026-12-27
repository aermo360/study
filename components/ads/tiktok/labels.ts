/** Etykiety TikTok Ads Manager w symulatorze (tłumaczenia z angielskiego, do potwierdzenia na koncie). */
import type { Vars } from "@/lib/ads/i18n";
import type { PlatformDef, ResultKind } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import type { Delivery } from "@/lib/ads/simulate";

/** Funkcja przekładu z useTx() (polski tekst = klucz, lib/ads/i18n). */
export type T = (pl: string, vars?: Vars) => string;

/** Stan w kolumnie „Stan” (kampania, grupa reklam i reklama są rodzaju żeńskiego). */
export function ttDelivery(t: T, d: Delivery): string {
  switch (d) {
    case "active":
      return t("Aktywna");
    case "learning":
      return t("W fazie nauki");
    case "learning_limited":
      return t("Ograniczona faza nauki");
    case "rejected":
      return t("Odrzucona");
    case "off":
      return t("Wyłączona");
    case "not_delivering":
      return t("Nie wyświetla się");
    case "completed":
      return t("Zakończona");
    case "scheduled":
      return t("Nie rozpoczęła się");
    case "limited_bid":
      return t("Ograniczone przez stawkę");
    case "limited_audience":
      return t("Aktywna · mała grupa odbiorców");
  }
}

export type Col = "budget" | "spend" | "cpc" | "cpm" | "impressions" | "reach" | "frequency" | "clicks" | "ctr" | "results" | "cpr" | "rate" | "roas";

/** Kolumny tabeli kampanii (etykiety po polsku, na ekranie przez t(label); klucze w lib/ads/i18n/keys-tiktok.ts). */
export const TT_COLUMNS: { key: Col; label: string; extra?: boolean }[] = [
  { key: "budget", label: "Budżet" },
  { key: "spend", label: "Koszt całkowity" },
  { key: "cpc", label: "CPC (miejsce docelowe)" },
  { key: "cpm", label: "CPM" },
  { key: "impressions", label: "Wyświetlenia" },
  { key: "reach", label: "Zasięg", extra: true },
  { key: "frequency", label: "Częstotliwość", extra: true },
  { key: "clicks", label: "Kliknięcia (miejsce docelowe)" },
  { key: "ctr", label: "CTR (miejsce docelowe)" },
  { key: "results", label: "Wyniki" },
  { key: "cpr", label: "Koszt na wynik" },
  { key: "rate", label: "Współczynnik wyników" },
  { key: "roas", label: "ROAS (płatności)" },
];

export const TT_DOT: Record<Delivery, string> = {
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

/** Co liczy kolumna „Wyniki” (nazwy jak w raportach TikToka). */
export function ttResultLabel(t: T, platform: PlatformDef, kind: ResultKind | null, event: string): string {
  switch (kind) {
    case "conversion":
      return event ? t(labelOf(platform.events, event)) : t("Konwersje");
    case "value":
      return t("Zakup (wartość)");
    case "lpv":
      return t("Wyświetlenia strony docelowej");
    case "link_click":
      return t("Kliknięcia (miejsce docelowe)");
    case "reach":
      return t("Zasięg");
    case "thruplay":
      return t("Wyświetlenia wideo 6 s");
    case "engagement":
      return t("Obserwujący i wizyty w profilu");
    case "lead":
      return t("Kontakty");
    case "install":
      return t("Instalacje aplikacji");
    default:
      return t("Wyniki");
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

/** Skróty dni tygodnia (od poniedziałku, jak w siatce godzin emisji). */
export function ttDays(t: T): string[] {
  return [t("Pon"), t("Wt"), t("Śr"), t("Czw"), t("Pt"), t("Sob"), t("Nd")];
}

export function slugHandle(name: string): string {
  return `@${name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9.]+/g, "")}`;
}
