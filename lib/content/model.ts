/**
 * Model symulatora SEO i treści: trzy rodzaje pracy na jednej firmie (Szprycha, serwis i sklep rowerowy we Wrocławiu).
 * - keywords: intencje fraz, klastry i podstrony, priorytety,
 * - page: optymalizacja podstrony (title, opis, URL, treść w Markdown, dane LocalBusiness),
 * - article: brief i artykuł,
 * - decide: decyzje na kartach (etap lejka, miesiąc publikacji, błąd NAP, akcja z Search Console…),
 * - snippets: title i opis dla kilku podstron z podglądem wyniku w Google.
 */

export type Intent = "info" | "commercial" | "transactional" | "local" | "navigational";

export const INTENT_LABELS: Record<Intent, string> = {
  info: "Informacyjna",
  commercial: "Komercyjna (porównuje przed zakupem)",
  transactional: "Transakcyjna (chce kupić / zamówić)",
  local: "Lokalna (w pobliżu, w mieście)",
  navigational: "Nawigacyjna (szuka marki)",
};

export type Cluster = { id: string; name: string; page: string };

export type KeywordDoc = {
  /** Intencja wybrana przez ucznia dla frazy. */
  intents: Record<string, Intent | "">;
  clusters: Cluster[];
  /** Fraza → id klastra. */
  assign: Record<string, string>;
  priorities: { keyword: string; why: string }[];
};

export type LocalBusiness = { enabled: boolean; name: string; street: string; postal: string; city: string; phone: string };

export type PageDoc = { title: string; meta: string; slug: string; body: string; schema: LocalBusiness };

export type Brief = { keyword: string; intent: Intent | ""; angle: string; outline: string; eeat: string; cta: string };

export type ArticleDoc = { brief: Brief; title: string; meta: string; body: string };

/** Odpowiedzi w zadaniu z decyzjami: klucz `${itemId}.${fieldId}` → wybrana wartość. */
export type DecideDoc = { answers: Record<string, string> };

/** Title i opis każdej podstrony (klucz = id podstrony). */
export type SnippetsDoc = { items: Record<string, { title: string; meta: string }> };

/** Plik wgrany przez studenta (zadanie z Pomelli). Bajty są w tabeli content_files, w dokumencie tylko id. */
export type UploadKind = "dna" | "creative";
export type UploadFile = { id: string; name: string; kind: UploadKind };
/** Zadanie z wgrywaniem plików: adres strony, polecenie, pliki i komentarz. */
export type UploadDoc = { url: string; prompt: string; fix: string; files: UploadFile[] };

export type ContentDoc = { keywords?: KeywordDoc; page?: PageDoc; article?: ArticleDoc; decide?: DecideDoc; snippets?: SnippetsDoc; upload?: UploadDoc };

export type DecideOption = { value: string; label: string };
export type DecideField = { id: string; label: string; options: DecideOption[] };

/** Obrazek przy karcie: wykres sezonowości, wizytówka, opinia, wiersz z Search Console, post… */
export type DecideVisual =
  | { type: "text"; text: string }
  | { type: "post"; channel: string; text: string }
  | { type: "trend"; values: number[] }
  | { type: "listing"; source: string; name: string; address: string; phone: string }
  | { type: "review"; stars: number; author: string; text: string }
  | { type: "gsc"; page: string; query?: string; clicks?: number; impr?: number; pos?: number; status?: string; note?: string };

export type DecideItem = {
  id: string;
  title: string;
  visual?: DecideVisual;
  /** Pola tej karty (domyślnie wszystkie pola sekcji). */
  fields?: string[];
  /** Własne opcje dla pola na tej karcie (np. trzy odpowiedzi na opinię). */
  options?: Record<string, DecideOption[]>;
};

export type DecideSection = { id: string; title: string; intro: string; fields: DecideField[]; items: DecideItem[] };

export const answerKey = (item: string, field: string) => `${item}.${field}`;

/** Pola karty: własne opcje karty mają pierwszeństwo przed opcjami sekcji. */
export function itemFields(sec: DecideSection, item: DecideItem): DecideField[] {
  return sec.fields.filter((f) => !item.fields || item.fields.includes(f.id)).map((f) => ({ ...f, options: item.options?.[f.id] ?? f.options }));
}

/** Etykieta wybranej wartości (panel prowadzącego). */
export function optionLabel(sec: DecideSection, item: DecideItem, fieldId: string, value: string | undefined): string {
  if (!value) return "—";
  return itemFields(sec, item).find((f) => f.id === fieldId)?.options.find((o) => o.value === value)?.label ?? value;
}

export type SnippetPage = { id: string; url: string; topic: string; keyword: string; facts: string[] };

/** Fraza z danymi z narzędzia (wolumen, trudność, CPC) i miniaturą wyników Google. */
export type KeywordRow = {
  keyword: string;
  volume: number;
  /** Trudność 0–100. */
  kd: number;
  cpc: number;
  /** Co widać w wynikach Google (podpowiedź do intencji). */
  serp: string[];
};

/** Podstrony, do których można przypisać klaster. */
export const PAGES = [
  { value: "/", label: "Strona główna (/)" },
  { value: "/serwis-rowerowy-wroclaw", label: "Serwis (/serwis-rowerowy-wroclaw)" },
  { value: "/cennik", label: "Cennik (/cennik)" },
  { value: "/sklep/rowery-gravel", label: "Sklep: rowery gravel (/sklep/rowery-gravel)" },
  { value: "/sklep/akcesoria", label: "Sklep: akcesoria (/sklep/akcesoria)" },
  { value: "/kontakt", label: "Kontakt i dojazd (/kontakt)" },
  { value: "new", label: "Nowy artykuł na blogu" },
];
