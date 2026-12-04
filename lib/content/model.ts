/**
 * Model symulatora SEO i treści: trzy rodzaje pracy na jednej firmie (Szprycha, serwis i sklep rowerowy we Wrocławiu).
 * - keywords: intencje fraz, klastry i podstrony, priorytety,
 * - page: optymalizacja podstrony (title, opis, URL, treść w Markdown, dane LocalBusiness),
 * - article: brief i artykuł.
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

export type ContentDoc = { keywords?: KeywordDoc; page?: PageDoc; article?: ArticleDoc };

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
