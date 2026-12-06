/**
 * Model kampanii w symulatorze reklam: wspólny dla platform (Meta, TikTok, Google, Reddit, LinkedIn).
 * Struktura: kampania → zestawy reklam (w TikToku i Google „grupy reklam”) → reklamy.
 * Kwoty w złotych (liczby z groszami), daty jako „YYYY-MM-DD” w UTC: symulator ma własny kalendarz scenariusza.
 */

export type PlatformId = "meta" | "tiktok" | "google" | "reddit" | "linkedin";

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
  /** Języki odbiorców (TikTok; id z lib/ads/geo.ts → LANGUAGES); brak = wszystkie. */
  languages?: string[];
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
  /** Reddit dodaje „text”: post tekstowy (free-form) bez obrazu, treść w `body`. */
  format: "single" | "carousel" | "video" | "text";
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
  /** Google: elastyczna reklama w wyszukiwarce (RSA). Adres strony docelowej to `url`. */
  rsa?: Rsa;
  /** Reddit: treść posta (tekst pod nagłówkiem; w poście tekstowym jedyna treść). Nagłówek posta to `primaryText`. */
  body?: string;
  /** Reddit: „Allow comments on Reddit post”, czyli komentarze pod postem reklamowym (brak = wyłączone). */
  allowComments?: boolean;
  /** LinkedIn: formularz generowania potencjalnych klientów (cel „Generowanie potencjalnych klientów”). */
  leadForm?: LeadForm;
};

/**
 * LinkedIn: formularz generowania potencjalnych klientów. Pola z profilu (`fields`, id z lib/ads/linkedin-audience.ts)
 * wypełniają się same; pytania niestandardowe (`questions`, najwyżej 3) wpisuje odbiorca. Wymagany adres polityki prywatności.
 */
export type LeadForm = {
  name: string;
  headline: string;
  details: string;
  fields: string[];
  questions: string[];
  privacyUrl: string;
  thankYou: string;
  /** Link w potwierdzeniu (np. kalendarz demo), z parametrami UTM. */
  thankYouUrl: string;
};

/** LinkedIn: atrybuty odbiorców (id z lib/ads/linkedin-audience.ts). W obrębie atrybutu LUB, między atrybutami I („Zawęź”). */
export type LinkedInTargeting = {
  functions: string[];
  seniorities: string[];
  titles: string[];
  industries: string[];
  sizes: string[];
  /** „Ostatnia lub stała lokalizacja” (domyślnie), „Stała lokalizacja” albo „Ostatnia lokalizacja”. */
  locationType: "recent_or_permanent" | "permanent" | "recent";
  /** Język profilu (dokładnie jeden). */
  language: "pl" | "en";
};

/** Google: typ dopasowania słowa kluczowego. W szkicu słowo jest zapisane jak w panelu: `słowo`, `"słowo"`, `[słowo]`. */
export type MatchType = "broad" | "phrase" | "exact";

/** Nagłówek lub tekst reklamy RSA; `pin` = przypięcie do pozycji (nagłówki 1–3, teksty 1–2), null = bez przypięcia. */
export type RsaText = { text: string; pin: number | null };

export type Rsa = { headlines: RsaText[]; descriptions: RsaText[]; path1: string; path2: string };

/** Zasób „Link do podstrony”: tekst linku (25 znaków), dwa wiersze opisu (35 znaków), adres. */
export type Sitelink = { text: string; line1: string; line2: string; url: string };

/** Harmonogram reklam: dni tygodnia (0 = poniedziałek) i godziny od–do (0–24, czas konta). */
export type AdSchedule = { days: number[]; from: number; to: number };

/** Na czym kampania w sieci wyszukiwania ma się skupić (strategia ustalania stawek). */
export type GoogleFocus = "conversions" | "conversion_value" | "clicks" | "impression_share";

/** Ustawienia kampanii w sieci wyszukiwania Google (w Google lokalizacja, daty i budżet są na poziomie kampanii). */
export type GoogleSettings = {
  focus: GoogleFocus;
  /** Docelowy CPA w zł (konwersje), docelowy ROAS w % (wartość konwersji) albo docelowy udział w wyświetleniach w %. */
  target: number | null;
  /** Limit maksymalnej stawki CPC (kliknięcia, udział w wyświetleniach). */
  maxCpc: number | null;
  /** Cele konwersji kampanii (id działań z definicji platformy). */
  conversionGoals: string[];
  searchPartners: boolean;
  display: boolean;
  locations: LocationTarget[];
  /** Opcje lokalizacji: obecność albo obecność lub zainteresowanie. */
  locationMode: "presence" | "interest";
  languages: string[];
  /** Segmenty odbiorców i tryb: obserwacja (tylko raport) albo kierowanie (zawęża). */
  audiences: string[];
  audienceMode: "observation" | "targeting";
  schedule: AdSchedule | null;
  start: string;
  end: string | null;
  /** Automatyczne tagowanie (gclid) i opcje adresu URL kampanii. */
  autoTagging: boolean;
  trackingTemplate: string;
  urlSuffix: string;
  aiMax: boolean;
  /** Wykluczające słowa kluczowe kampanii (zapis jak słowa kluczowe). */
  negatives: string[];
  sitelinks: Sitelink[];
  callouts: string[];
  snippet: { header: string; values: string[] } | null;
  /** Zasób „Połączenie”: numer telefonu (pusty = brak). */
  phone: string;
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
  /** Google: słowa kluczowe grupy reklam (`słowo`, `"słowo"`, `[słowo]`). Domyślna maks. stawka CPC grupy to `bidAmount`. */
  keywords?: string[];
  /** Reddit: społeczności (subreddity, np. „r/MechanicalKeyboards”) z lib/ads/communities.ts. Słowa kluczowe Reddita są w `keywords` (zwykłe frazy). */
  communities?: string[];
  /**
   * LinkedIn: atrybuty odbiorców. „Włącz rozszerzenie grupy odbiorców” to `audience.advantagePlus`,
   * „Sieć odbiorców LinkedIn” to umiejscowienie `li_network` w `placements.selected`.
   */
  linkedin?: LinkedInTargeting;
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
  /** Google: ustawienia kampanii w sieci wyszukiwania. */
  google?: GoogleSettings;
};

/** Problem w konfiguracji: błąd blokuje publikację, ostrzeżenie nie. `path` wskazuje pole („adSets.0.audience”). */
export type Issue = { level: "error" | "warning"; path: string; message: string };

/** Decyzja w rundach optymalizacji, działa od początku dnia `day` (1 = pierwszy dzień emisji). */
export type Decision =
  | { day: number; kind: "toggle"; target: string; on: boolean }
  | { day: number; kind: "budget"; target: string; amount: number }
  | { day: number; kind: "swap"; target: string; mediaId: string }
  /** Google: wykluczające słowo kluczowe w kampanii (target = id kampanii). */
  | { day: number; kind: "negative"; target: string; text: string }
  /** Google: nowe słowo kluczowe w grupie reklam (target = id grupy). */
  | { day: number; kind: "keyword"; target: string; text: string }
  /** Google: maks. stawka CPC grupy reklam albo docelowy CPA kampanii (target = id grupy albo kampanii). */
  | { day: number; kind: "bid"; target: string; amount: number };

/** Pierwszy element listy albo undefined (skrót dla czytelności). */
export function first<T>(list: readonly T[]): T | undefined {
  return list[0];
}

/** Czy coś się w ogóle wyświetli: kampania włączona i co najmniej jeden włączony zestaw z włączoną reklamą. */
export function isLive(c: Campaign): boolean {
  return c.on && c.adSets.some((s) => s.on && s.ads.some((a) => a.on));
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

/** `attempt`: która publikacja (z karą) dała tę ocenę; pozwala przeliczyć teksty oceny w innym języku bez zmiany punktów. */
export type Grade = { pct: number; points: number; items: GradeItem[]; attempt?: number };
