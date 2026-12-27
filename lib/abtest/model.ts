/**
 * „Wyścig wariantów”: gra o testach A/B kreacji i stron w social media (Analityka social media).
 * Runda „race”: test dzień po dniu z losowym szumem; gracz sam decyduje, kiedy go zatrzymać.
 * Runda „chart”: gotowe dane do analizy (krzywe utrzymania widza, zmęczenie kreacji).
 * Prawda (prawdziwe współczynniki) jest tylko na serwerze; do przeglądarki trafiają liczniki z symulacji.
 */

export type Art = { emoji: string; bg: "warm" | "cool" | "dark" | "soft" | "green"; text: string; caption: string; format: "reel" | "post" | "page" };

export type Variant = { id: string; name: string; art: Art };

export type Segment = { id: string; label: string; share: number };

/** Prawdziwe współczynniki wariantu w segmencie (tylko serwer). */
export type Rates = { ctr: number; cvr: number; aov: number };

export type MetricId = "ctr" | "cvr" | "perMille" | "cpa" | "aov" | "revMille";

export type Question = {
  id: string;
  label: string;
  unit: string;
  /** Podpowiedź, skąd wziąć liczbę. */
  hint?: string;
};

export type Option = { id: string; label: string };

type RoundBase = {
  id: string;
  n: number;
  title: string;
  lesson: string;
  story: string;
  variants: Variant[];
  /** Opcje typowania przed startem (na oko). */
  predictions: Option[];
  decisions: Option[];
  questions: Question[];
  /** Slajd z omówieniem pułapki. */
  slide?: { deck: string; slide: number };
};

export type RaceRound = RoundBase & {
  kind: "race";
  /** Pierwszy etap lejka: „wyświetlenia” reklamy albo „wejścia” na stronę (wtedy bez kliknięć). */
  top: "impressions" | "visits";
  metrics: MetricId[];
  /** Metryka, po której rozstrzyga się test (wskaźnik „szansa na wygraną”). */
  primary: MetricId;
  segments: Segment[];
  /** Ruch dzienny na wariant przy podziale 50/50. */
  daily: number;
  maxDays: number;
  /** CPM w zł (koszt 1000 wyświetleń) albo koszt wejścia × 1000 przy „visits”. */
  cpm: number;
};

export type ChartRound = RoundBase & {
  kind: "chart";
  chart: "retention" | "fatigue";
};

export type Round = RaceRound | ChartRound;

/** Część ukryta: prawda i klucz oceny. */
export type RaceTruth = {
  kind: "race";
  rates: Record<string, Record<string, Rates>>;
  /** Faktyczny udział wariantów w ruchu (SRM, gdy różny od 50/50). */
  split: Record<string, number>;
  prediction: string;
  decision: string;
  /** Decyzje, które ogłaszają zwycięzcę testu (do licznika „fałszywi zwycięzcy”; „zostajemy przy obecnej” to nie wygrana). */
  claims: string[];
  /** Zwycięzcy nie da się tu uczciwie ogłosić przy żadnym wyniku (test A/A, zły podział ruchu). */
  noWinner?: boolean;
  /** Decyzja „zwycięzca” wymaga pewności: [wariant lepszy, wariant gorszy, segment] (null = razem). */
  confidence?: Array<{ better: string; worse: string; segment: string | null }>;
  /** Do tylu dni test jest „oszczędny”. */
  goodDays: number;
  /** Decyzja przed tym dniem to zgadywanie (połowa punktów za decyzję), np. „brak różnicy” po dwóch dniach. */
  minDays?: number;
  /** Druga decyzja, którą uznajemy w pełni, gdy w danych gracza różnica B–A w metryce głównej nie osiągnęła progu pewności. */
  unclear?: { decision: string; better: string; worse: string };
  /** Klucz pytań liczony z danych gracza. */
  answers: Record<string, { value: (d: RaceData) => number; tol: number; rel?: boolean }>;
  reveal: string;
};

export type ChartTruth = {
  kind: "chart";
  prediction: string;
  decision: string;
  answers: Record<string, { value: (d: ChartData) => number; tol: number; rel?: boolean }>;
  reveal: string;
};

export type Counts = { top: number; clicks: number; buys: number; revenue: number };

/** Dzienne liczniki: dzień → wariant → segment → liczniki. */
export type RaceData = { kind: "race"; days: Array<Record<string, Record<string, Counts>>> };

export type RetentionSeries = { variant: string; curve: number[]; views: number; ctr: number };
export type FatigueWeek = { week: number; frequency: number; ctr: number; cpa: number; spend: number };
export type ChartData =
  | { kind: "chart"; chart: "retention"; series: RetentionSeries[] }
  | { kind: "chart"; chart: "fatigue"; target: number; weeks: FatigueWeek[] };

export type PlayState = {
  prediction: string | null;
  day: number;
  stopped: boolean;
  decision: string | null;
  answers: Record<string, number | null>;
  result: RoundResult | null;
  /** Decyzja zapisana po odsłonie rundy na rzutniku (znacznik w panelu, bez wpływu na punkty). */
  afterReveal?: boolean;
};

export type ScoreLine = { id: string; label: string; earned: number; max: number; note?: string };

export type RoundResult = {
  points: number;
  max: number;
  lines: ScoreLine[];
  correctDecision: boolean;
  correctPrediction: boolean;
  /** Szansa wybranego zwycięzcy w chwili zatrzymania (tylko rundy z wyścigiem). */
  confidence: number | null;
  /** Szansa, że drugi wariant jest lepszy od pierwszego (razem, metryka główna) w chwili zatrzymania; do panelu. */
  pSecond: number | null;
  /** Dzień zatrzymania testu (0 w rundach z wykresem). */
  day: number;
  reveal: string;
  truth: string;
  /** Poprawne odpowiedzi liczbowe (do pokazania po rundzie). */
  key: Record<string, number>;
};

export const EMPTY_STATE: PlayState = { prediction: null, day: 0, stopped: false, decision: null, answers: {}, result: null };

export const METRIC_LABEL: Record<MetricId, string> = {
  ctr: "CTR",
  cvr: "Konwersja z kliknięcia",
  perMille: "Zakupy na 1000",
  cpa: "Koszt zakupu (CPA)",
  aov: "Średni koszyk",
  revMille: "Przychód na 1000",
};
