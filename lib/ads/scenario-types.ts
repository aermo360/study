/**
 * Typy scenariuszy. Same scenariusze (z wzorcowymi rozwiązaniami) są w lib/ads/scenarios, tylko na serwerze;
 * do przeglądarki trafia PublicScenario.
 */
import type { Budget, Campaign, Decision, Gender, LocationTarget, PlatformId, SlideRef } from "./model";

export type BusinessGoal = "sales" | "visits" | "leads";

export type Brief = {
  goal: BusinessGoal;
  /** Treść briefu od klienta (akapity). */
  paragraphs: string[];
  /** Najważniejsze liczby w tabelce obok briefu. */
  facts: { label: string; value: string }[];
  domain: string;
  /** Średnia wartość zamówienia (lub wizyty) w zł i marża brutto (0..1). */
  aov: number;
  margin: number;
  budget: Budget;
  start: string;
  end: string | null;
  /** Koszt wyniku z poprzednich kampanii (zł), jeśli klient go zna: do oceny budżetu wobec fazy nauki. */
  cpa?: number;
  /** Jak nazywamy prawdziwy efekt biznesowy w wynikach („Zakupy”, „Wizyty w kawiarni (szacunek)”). */
  outcome: string;
};

/** Prawda o rynku: kto naprawdę kupuje. Uczeń jej nie widzi, wynika z briefu. */
export type Truth = {
  geo: LocationTarget[];
  ageMin: number;
  ageMax: number;
  gender: Gender;
  interests: string[];
  /** Prawdziwa konwersja z wejścia na stronę przy idealnym celu i odbiorcach. */
  cvr: number;
  /** Ile leadów przypada na jednego klienta (zdarzenie „Lead”). Brak = 1,6. */
  leadsPerCustomer?: number;
  objectives: string[];
  goals: string[];
  event?: string;
  ctas: string[];
  special: string[];
  /** Najlepsze kreacje (do oceny doboru). */
  bestCreatives: string[];
  /** Klient naprawdę coś daje za darmo (np. „pierwsza kawa gratis”): przy zaostrzonej weryfikacji wolno pisać „gratis”. */
  free?: boolean;
  /** TikTok: klient ma autoryzację Spark Ads (post twórcy), więc oceniamy, czy jej użyto. */
  spark?: boolean;
  /** Reddit: społeczności, w których naprawdę są klienci (id z lib/ads/communities.ts). */
  communities?: string[];
  /** Reddit: tematy społeczności pokrewnych (pół trafienia), np. „pc”, „tabletop”. */
  topics?: string[];
  /** Reddit: rdzenie słów, po których szukają klienci (słowo kluczowe trafne, gdy zawiera któryś z nich). */
  keywords?: string[];
  /** Reddit: klient będzie odpowiadał w komentarzach, więc warto je włączyć („Allow comments on Reddit post”). */
  comments?: boolean;
  /**
   * LinkedIn: kto naprawdę kupuje (id z lib/ads/linkedin-audience.ts): funkcje stanowisk, poziomy w hierarchii,
   * rozmiary firm, opcjonalnie branże i stanowiska. `formFields` = pola, których dział sprzedaży naprawdę potrzebuje.
   */
  li?: { functions: string[]; seniorities: string[]; sizes: string[]; industries?: string[]; titles?: string[]; formFields?: string[] };
};

export type FixSeed = {
  id: string;
  label: string;
  /** true = błąd wciąż jest w kampanii. */
  present: (c: Campaign) => boolean;
  /** Jaka część błędu jest już naprawiona (0–1), gdy `present` jeszcze zwraca true. */
  partly?: (c: Campaign) => number;
  why: string;
  fix: string;
  slide?: SlideRef;
};

/** Intencja zapytania w wyszukiwarce: kto to wpisuje i czy może zostać klientem. */
export type SearchIntent = "buy" | "price" | "research" | "diy" | "job" | "free" | "shop" | "elsewhere";

/** Jedno zapytanie z puli scenariusza (dzienna liczba wyszukiwań w obszarze działania klienta). */
export type SearchQuery = {
  text: string;
  volume: number;
  intent: SearchIntent;
  /** Typowy koszt kliknięcia konkurencji na górze strony (zł): wyznacza poziom aukcji. */
  cpc: number;
  /** Temat (grupa usług) albo null dla zapytań bez wartości. */
  theme: string | null;
  /** Zapytanie z nazwą miasta klienta (inaczej szukają go też ludzie spoza obszaru działania). */
  local: boolean;
  /** Słowa, z którymi Google wiąże zapytanie znaczeniowo (dopasowanie przybliżone). */
  related?: string[];
};

export type SearchTheme = { id: string; label: string; page: string };

/** Rynek wyszukiwania w scenariuszu Google: pula zapytań, tematy usług i strony klienta. */
export type SearchMarket = {
  queries: SearchQuery[];
  themes: SearchTheme[];
  /** Ścieżki w domenie klienta, które są złą stroną docelową (kariera, blog). */
  badPages: string[];
  /** Jak dzielą się konwersje między działania (np. telefon 0,6, formularz 0,4). */
  conversionSplit: Record<string, number>;
  /** Typowy CPC w branży (do oceny budżetu wobec stawki). */
  typicalCpc: number;
};

export type RoundsSpec = {
  /** Od którego dnia uczeń widzi wyniki (np. 3) i ile dni trwa całość (np. 12). */
  firstDay: number;
  lastDay: number;
  step: number;
  /** Decyzje wzorcowe (punkt odniesienia „optymalnie”). */
  ideal: Decision[];
  /** Na co zwrócić uwagę po rundzie (podpowiedzi po fakcie). */
  lessons: string[];
};

export type Scenario = {
  id: string;
  platform: PlatformId;
  kind: "brief" | "fix" | "rounds";
  title: string;
  lead: string;
  minutes: number;
  maxPoints: number;
  ready: boolean;
  /**
   * `page` = strona na Facebooku (Meta) albo własna tożsamość (TikTok). `accounts` = konta TikTok dostępne w Spark Ads
   * (konto marki i twórcy, którzy dali kod autoryzacji); brak = tylko konto marki. `posts` = posty twórców
   * (konto → kreacje z biblioteki); pozostałe filmy 9:16 są postami konta marki.
   */
  client: { name: string; industry: string; page: string; about: string; accounts?: string[]; posts?: Record<string, string[]> };
  /** Dzisiejsza data w kalendarzu scenariusza. */
  today: string;
  brief: Brief;
  truth: Truth;
  /** Kreacje z biblioteki dostępne w tym koncie. */
  creatives: string[];
  /** Szkic startowy (pusta kampania albo zepsute konto). */
  start: Campaign;
  /** Rozwiązanie wzorcowe (nigdy do przeglądarki). */
  reference: Campaign;
  seeds?: FixSeed[];
  rounds?: RoundsSpec;
  /** Google: rynek wyszukiwania (zapytania z intencją i kosztem). Nigdy do przeglądarki. */
  search?: SearchMarket;
};

/** Scenariusz bez kluczy: to widzi uczeń. */
export type PublicScenario = Omit<Scenario, "truth" | "reference" | "seeds" | "rounds" | "search"> & {
  rounds?: Pick<RoundsSpec, "firstDay" | "lastDay" | "step">;
  /** „Napraw konto”: ile błędów jest do znalezienia. */
  seedCount?: number;
  /** Google: pomysły na słowa kluczowe ze strony klienta (jak w kreatorze), z szacunkiem wyszukiwań miesięcznie. */
  ideas?: { text: string; monthly: number }[];
  /** Google: strony w witrynie klienta (do wyboru końcowego URL i linków do podstron). */
  pages?: string[];
};

export function publicScenario(s: Scenario): PublicScenario {
  const rest: Partial<Scenario> = { ...s };
  delete rest.truth;
  delete rest.reference;
  delete rest.seeds;
  delete rest.rounds;
  delete rest.search;
  const { seeds, rounds, search } = s;
  return {
    ...(rest as Omit<Scenario, "truth" | "reference" | "seeds" | "rounds" | "search">),
    ...(rounds ? { rounds: { firstDay: rounds.firstDay, lastDay: rounds.lastDay, step: rounds.step } } : {}),
    ...(seeds ? { seedCount: seeds.length } : {}),
    ...(search
      ? {
          // Kreator Google podpowiada frazy związane z usługami ze strony (bez intencji i kosztów, a więc bez rozwiązania).
          ideas: search.queries
            .filter((q) => q.theme !== null || q.intent === "free")
            .sort((a, b) => b.volume - a.volume)
            .slice(0, 14)
            .map((q) => ({ text: q.text, monthly: Math.round((q.volume * 30.4) / 10) * 10 })),
          pages: ["/", ...search.themes.map((t) => t.page), ...search.badPages],
        }
      : {}),
  };
}
