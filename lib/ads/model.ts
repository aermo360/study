/**
 * Model kampanii w symulatorze reklam: wspólny dla platform (Meta, potem TikTok, Google, Reddit).
 * Struktura: kampania → zestawy reklam (w TikToku i Google „grupy reklam”) → reklamy.
 * Kwoty w złotych (liczby z groszami), daty jako „YYYY-MM-DD” w UTC: symulator ma własny kalendarz scenariusza.
 */

export type PlatformId = "meta" | "tiktok" | "google" | "reddit";

/** Proporcje kreacji. */
export type Aspect = "1:1" | "4:5" | "9:16" | "1.91:1" | "16:9";

export type Budget = { kind: "daily" | "lifetime"; amount: number };

export type Gender = "all" | "male" | "female";

/** Lokalizacja z listy geo (lib/ads/geo.ts); radiusKm tylko dla miast („+ 2 km”). */
export type LocationTarget = { id: string; radiusKm?: number };

export type Audience = {
  /** Grupa odbiorców Advantage+: wiek, płeć i zainteresowania są tylko sugestiami dla systemu. */
  advantagePlus: boolean;
  locations: LocationTarget[];
  ageMin: number;
  ageMax: number;
  gender: Gender;
  /** Szczegółowe opcje targetowania (id z lib/ads/geo.ts → INTERESTS). */
  interests: string[];
};

/** Kreacja z biblioteki albo własny plik studenta (miniatura w data URL + deklaracje). */
export type MediaRef =
  | { kind: "library"; id: string }
  | {
      kind: "upload";
      id: string;
      aspect: Aspect;
      /** Miniatura WebP/JPEG jako data URL (najwyżej ~80 KB). */
      thumb: string;
      name: string;
      declared: { style: CreativeStyle; video: boolean; hook: boolean };
    };

export type CreativeStyle = "product" | "ugc" | "lifestyle" | "text" | "spot" | "beforeAfter";

export type Ad = {
  id: string;
  name: string;
  on: boolean;
  /** Strona na Facebooku / konto na Instagramie (tożsamość). */
  identity: string;
  format: "single" | "carousel" | "video";
  media: MediaRef[];
  primaryText: string;
  headline: string;
  description: string;
  cta: string;
  url: string;
  /** Parametry adresu URL, np. utm_source=facebook&utm_medium=paid_social. */
  urlParams: string;
  /** TikTok: reklama Spark Ads (post z konta TikTok marki lub twórcy zamiast „własnej tożsamości”). */
  spark?: boolean;
};

/** System operacyjny w kierowaniu na urządzenia (TikTok). */
export type DeviceOs = "all" | "android" | "ios";

export type AdSet = {
  id: string;
  name: string;
  on: boolean;
  /** Lokalizacja konwersji: website, instant_form, messaging, calls, app, on_ad. */
  conversionLocation: string;
  /** Cel skuteczności (id z definicji platformy). */
  performanceGoal: string;
  /** Zbiór danych (piksel) i zdarzenie konwersji. */
  pixel: boolean;
  event: string;
  budget: Budget | null;
  /** Kwota przy strategii „Docelowy koszt na wynik”/„Limit stawki”/„Docelowy ROAS”. */
  bidAmount: number | null;
  start: string;
  end: string | null;
  audience: Audience;
  placements: { advantage: boolean; selected: string[] };
  ads: Ad[];
  /** TikTok: urządzenia (system operacyjny). Brak = wszystkie. */
  devices?: DeviceOs;
  /**
   * TikTok: dayparting, czyli godziny emisji w tygodniu (0 = poniedziałek 0:00, 167 = niedziela 23:00, czas konta).
   * Brak lub null = cały dzień.
   */
  dayparting?: number[] | null;
};

export type Campaign = {
  id: string;
  name: string;
  on: boolean;
  objective: string | null;
  specialCategories: string[];
  /** Budżet kampanii Advantage+ (dawniej CBO): budżet na kampanii zamiast na zestawach. */
  campaignBudget: boolean;
  budget: Budget | null;
  bidStrategy: string;
  adSets: AdSet[];
};

/** Problem w konfiguracji: błąd blokuje publikację, ostrzeżenie nie. `path` wskazuje pole („adSets.0.audience”). */
export type Issue = { level: "error" | "warning"; path: string; message: string };

/** Decyzja w rundach optymalizacji, działa od początku dnia `day` (1 = pierwszy dzień emisji). */
export type Decision =
  | { day: number; kind: "toggle"; target: string; on: boolean }
  | { day: number; kind: "budget"; target: string; amount: number }
  | { day: number; kind: "swap"; target: string; mediaId: string };

/** Pierwszy element listy albo undefined (skrót dla czytelności). */
export function first<T>(list: readonly T[]): T | undefined {
  return list[0];
}

/** Wszystkie reklamy kampanii z ich zestawami. */
export function allAds(c: Campaign): { adSet: AdSet; ad: Ad; setIndex: number; adIndex: number }[] {
  return c.adSets.flatMap((adSet, setIndex) => adSet.ads.map((ad, adIndex) => ({ adSet, ad, setIndex, adIndex })));
}

/** Dni emisji zestawu (włącznie), gdy jest data końca; inaczej null. */
export function scheduleDays(start: string, end: string | null): number | null {
  if (!end) return null;
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) + 1 : null;
}

/** Data przesunięta o n dni (UTC). */
export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Odnośnik do slajdu z wyjaśnieniem: deck i numer slajdu (od 1). */
export type SlideRef = { deck: string; slide: number };

/** Jedna pozycja oceny (rubryka, błąd do naprawy, decyzja w rundach). */
export type GradeItem = {
  id: string;
  label: string;
  earned: number;
  max: number;
  ok: boolean;
  /** Dlaczego to ważne / co poszło nie tak. */
  why: string;
  /** Jak poprawić (gdy !ok). */
  fix?: string;
  slide?: SlideRef;
};

export type Grade = { pct: number; points: number; items: GradeItem[] };
