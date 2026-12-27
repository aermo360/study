/** Etykiety Menedżera kampanii LinkedIn w symulatorze: po polsku jak w panelu, na ekranie przez t() (lib/ads/i18n/linkedin.ts). */
import type { PlatformDef, ResultKind } from "@/lib/ads/platforms/types";
import { labelOf } from "@/lib/ads/platforms/types";
import type { Delivery } from "@/lib/ads/simulate";
import type { T } from "../reddit/labels";

/** Kolumna „Stan” (klucze słownika; tłumaczone przez t). */
export const LI_DELIVERY: Record<Delivery, string> = {
  active: "Aktywna",
  learning: "Faza nauki",
  learning_limited: "Ograniczona faza nauki",
  rejected: "Odrzucona",
  off: "Wstrzymana",
  not_delivering: "Nie wyświetla się",
  completed: "Zakończona",
  scheduled: "Zaplanowana",
  limited_audience: "Aktywna · mała grupa odbiorców",
  limited_bid: "Ograniczona przez stawkę",
};

export function liDeliveryHelp(t: T, d: Delivery): string {
  switch (d) {
    case "active":
      return t("Wyświetla się normalnie.");
    case "learning":
      return t("Faza nauki: system zbiera dane o wynikach. Koszty są wyższe i niestabilne.");
    case "learning_limited":
      return t("Za mało wyników, żeby wyjść z fazy nauki: za mały budżet albo za wąska grupa odbiorców.");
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
      return t("Wyświetla się, ale grupa odbiorców jest mała: te same osoby widzą reklamę coraz częściej.");
  }
}

/** Kolumny tabeli (etykiety i objaśnienia są kluczami słownika; lib/ads/i18n/keys-linkedin.ts). */
export const LI_COLUMNS: { key: string; label: string; tip?: string }[] = [
  { key: "budget", label: "Budżet" },
  { key: "spend", label: "Wydano" },
  { key: "impressions", label: "Wyświetlenia" },
  { key: "ecpm", label: "Średni CPM", tip: "Średni koszt tysiąca wyświetleń. Na LinkedIn zwykle dużo wyższy niż na Facebooku czy TikToku." },
  { key: "clicks", label: "Kliknięcia" },
  { key: "ctr", label: "CTR", tip: "Współczynnik klikalności: kliknięcia / wyświetlenia. Reklamy w kanale LinkedIn mają zwykle 0,3–0,6%." },
  { key: "ecpc", label: "Średni CPC", tip: "Średni koszt kliknięcia." },
  { key: "results", label: "Wyniki", tip: "To, pod co optymalizuje grupa reklam (np. wysłane formularze albo konwersje z Insight Tagu). Bez konwersji z Insight Tagu kolumna jest pusta, choć zgłoszenia mogły być." },
  { key: "cpr", label: "Koszt wyniku", tip: "Wydatki / wyniki. Przy formularzach to koszt potencjalnego klienta (CPL)." },
  { key: "leadrate", label: "Odsetek wypełnień", tip: "Ile osób, które otworzyły formularz, go wysłało. Krótki formularz z danymi z profilu: zwykle ok. 10%." },
];

export const LI_DOT: Record<Delivery, string> = {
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

/** Co liczy kolumna „Wyniki” (klucz słownika). */
export function liResultLabel(platform: PlatformDef, kind: ResultKind | null, event: string): string {
  switch (kind) {
    case "conversion":
    case "value":
      return event ? labelOf(platform.events, event) : "Konwersje";
    case "link_click":
      return "Kliknięcia";
    case "reach":
      return "Zasięg";
    case "impressions":
      return "Wyświetlenia";
    case "thruplay":
      return "Wyświetlenia wideo";
    case "engagement":
      return "Kliknięcia zainteresowania";
    case "lead":
      return "Potencjalni klienci";
    default:
      return "Wyniki";
  }
}
