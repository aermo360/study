/**
 * „Detektyw z mapą cieplną”: gra o analizie zachowań użytkowników w panelu podobnym do Microsoft Clarity
 * (mapa kliknięć, mapa przewijania, sygnały frustracji, nagrania sesji, lejek), dla wymyślonego sklepu Lumi.
 * Runda = jedna strona i jeden problem: diagnoza (element + sygnał) → hipoteza → zmiana do testu → wynik testu A/B.
 * Część publiczna (Round, Evidence) idzie do przeglądarki; klucz odpowiedzi i prawdziwe efekty zmian są tylko na serwerze (truth.ts).
 */

export type Device = "phone" | "desktop";

export const DEVICE_LABEL: Record<Device, string> = { phone: "Telefon", desktop: "Komputer" };

/** Rodzaj bloku makiety strony (uproszczony wygląd, bez prawdziwej grafiki). */
export type BlockKind =
  | "nav"
  | "steps"
  | "image"
  | "thumbs"
  | "title"
  | "price"
  | "button"
  | "text"
  | "fields"
  | "choices"
  | "alert"
  | "hero"
  | "tiles"
  | "newsletter"
  | "reviews"
  | "footer";

export type Block = {
  id: string;
  kind: BlockKind;
  /** Nazwa elementu w diagnozie i na liście „najczęściej klikane”. */
  label: string;
  text?: string;
  sub?: string;
  items?: string[];
  /** Wysokość bloku w pikselach makiety (szerokość: telefon 300, komputer 640). */
  h: Record<Device, number>;
};

/** Kliknięcia w element w okresie analizy (do mapy kliknięć). x, y: środek plamy w % bloku. */
export type Hotspot = { el: string; x: number; y: number; all: number; dead: number; rage: number };

export type ClickFilter = "all" | "dead" | "rage";

export const CLICK_FILTER_LABEL: Record<ClickFilter, string> = {
  all: "Wszystkie kliknięcia",
  dead: "Martwe kliknięcia",
  rage: "Wściekłe kliknięcia",
};

export type ScrollMap = {
  /** Średnia linia zgięcia: ile pikseli makiety widać bez przewijania. */
  fold: number;
  /** Odsetek użytkowników, którzy zobaczyli górę bloku (0–100). */
  reach: Record<string, number>;
};

export type SignalKind = "dead" | "rage" | "excessive" | "quickback";

export const SIGNAL_LABEL: Record<SignalKind, string> = {
  dead: "Martwe kliknięcia",
  rage: "Wściekłe kliknięcia",
  excessive: "Nadmierne przewijanie",
  quickback: "Szybkie powroty",
};

export const SIGNAL_HELP: Record<SignalKind, string> = {
  dead: "Kliknięcie, po którym nic się nie dzieje (element wygląda na klikalny, a nie jest).",
  rage: "Kilka szybkich kliknięć w to samo miejsce: użytkownik się złości, bo coś „nie działa”.",
  excessive: "Przewijanie w dół i w górę ponad normę: użytkownik czegoś szuka.",
  quickback: "Wejście na stronę i szybki powrót tam, skąd przyszedł: strona nie spełniła oczekiwań.",
};

/** Sygnał frustracji: % sesji z sygnałem na telefonie i na komputerze oraz zwykły poziom w sklepie. */
export type Signal = { id: SignalKind; phone: number; desktop: number; norm: number };

export type EventKind = "view" | "click" | "dead" | "rage" | "scroll" | "error" | "back" | "exit" | "cart" | "buy" | "type";

export type Recording = {
  id: string;
  device: Device;
  /** Długość nagrania, np. „0:42”. */
  length: string;
  source: string;
  events: Array<{ t: string; kind: EventKind; text: string }>;
  outcome: "exit" | "buy" | "cart" | "back" | "signup";
};

export type FunnelStep = { label: string; phone: number; desktop: number };

export type Note = { icon: string; title: string; text: string };

export type Evidence = {
  period: string;
  sessions: Record<Device, number>;
  clicks: Record<Device, Hotspot[]>;
  scroll: Record<Device, ScrollMap>;
  signals: Signal[];
  recordings: Recording[];
  funnel: { title: string; steps: FunnelStep[] };
  /** Dodatkowa tabelka (np. szybkie powroty wg źródła ruchu). */
  breakdown?: { title: string; rows: Array<{ label: string; value: number; unit: string }> };
};

export type Option = { id: string; label: string };

export type Round = {
  id: string;
  n: number;
  title: string;
  /** Czego uczy runda (pokazywane uczniowi dopiero po rundzie, bo zdradza odpowiedź). */
  lesson: string;
  story: string;
  page: { url: string; title: string };
  /** Urządzenie, które panel pokazuje na start. */
  device: Device;
  blocks: Block[];
  notes: Note[];
  evidence: Evidence;
  /** Diagnoza: elementy do wyboru (id bloku albo „none”) i sygnały. */
  suspects: Option[];
  signals: Option[];
  hypotheses: Option[];
  changes: Option[];
  /** Test A/B wybranej zmiany: metryka, poziom wyjściowy, sesje na wariant, długość. */
  test: { metric: string; baseline: number; sessions: number; days: number };
};

/** Klucz rundy (tylko serwer). „ok”: odpowiedź częściowo trafna (połowa punktów). */
export type Truth = {
  /** `full`: równorzędna odpowiedź (pełne punkty), `ok`: blisko (połowa). */
  element: { best: string; full?: string[]; ok?: string[] };
  signal: { best: string; ok?: string[] };
  hypothesis: string;
  /** Punkty (0–30) i prawdziwy efekt każdej zmiany (względna zmiana metryki testu, np. 0,14 = +14%). „skip” = nie testujemy, „untestable” = tego nie sprawdzi test A/B strony. */
  changes: Record<string, { score: number; uplift: number; skip?: boolean; untestable?: boolean }>;
  /** Przy „nie testujemy”: zmiana, której test pokazujemy jako „co by było”. */
  ghost?: string;
  /** Dlaczego błędne odpowiedzi są błędne (krok → id opcji → wyjaśnienie, pokazywane po rundzie). */
  why: { element: Record<string, string>; signal: Record<string, string>; hypothesis: Record<string, string>; change: Record<string, string> };
  /** Nazwa pułapki przy hipotezach (do panelu prowadzącego). */
  traps: Record<string, string>;
  truth: string;
  reveal: string;
};

export type Step = "diagnosis" | "hypothesis" | "change";

export type PlayState = {
  /** 0: diagnoza, 1: hipoteza, 2: zmiana, 3: koniec. */
  step: number;
  element: string | null;
  signal: string | null;
  hypothesis: string | null;
  change: string | null;
  /** Zakładki dowodów, które gracz otworzył przed diagnozą. */
  seen: string[];
  result: RoundResult | null;
  /** Ostatni krok zapisany po omówieniu sprawy na rzutniku (znacznik w panelu, bez wpływu na punkty). */
  afterReveal?: boolean;
};

export const EMPTY_STATE: PlayState = { step: 0, element: null, signal: null, hypothesis: null, change: null, seen: [], result: null };

export const EVIDENCE_TABS = ["clicks", "scroll", "signals", "recordings", "funnel"] as const;
export type EvidenceTab = (typeof EVIDENCE_TABS)[number];
export const EVIDENCE_LABEL: Record<EvidenceTab, string> = {
  clicks: "Mapa kliknięć",
  scroll: "Mapa przewijania",
  signals: "Pulpit",
  recordings: "Nagrania",
  funnel: "Lejek",
};

export type ScoreLine = { id: string; label: string; earned: number; max: number; note?: string };

export type TestArm = { sessions: number; conv: number };

export type TestResult = {
  metric: string;
  days: number;
  /** Gracz wybrał „nie testujemy”: pokazujemy test zmiany-pokusy jako „co by było”. */
  skipped: boolean;
  /** Wybór nie zmienia strony (np. wyłączenie reklamy), więc testu A/B nie ma: liczb nie pokazujemy. */
  untestable?: boolean;
  /** Zmiana, której test pokazujemy. */
  tested: string;
  a: TestArm;
  b: TestArm;
  /** Zaobserwowana względna zmiana (np. 0,12 = +12%). */
  uplift: number;
  /** Szansa, że B jest lepsze od A (0–1). */
  chance: number;
  verdict: "win" | "lose" | "flat";
  /** Prawdziwy efekt zmiany (pokazywany po rundzie). */
  trueUplift: number;
};

export type RoundResult = {
  points: number;
  max: number;
  lines: ScoreLine[];
  correct: { element: boolean; signal: boolean; hypothesis: boolean; change: boolean };
  test: TestResult;
  truth: string;
  reveal: string;
  /** Najlepsze odpowiedzi (etykiety) do pokazania po rundzie. */
  best: { element: string; signal: string; hypothesis: string; change: string };
  /** Wyjaśnienia do błędnych wyborów gracza. */
  why: string[];
};

export const MAX_POINTS = { element: 25, signal: 15, hypothesis: 30, change: 30 } as const;

/** Górna krawędź każdego bloku makiety i wysokość całej strony (piksele makiety). */
export function blockTops(blocks: Block[], device: Device): { tops: number[]; total: number } {
  const tops: number[] = [];
  const total = blocks.reduce((y, b) => {
    tops.push(y);
    return y + b.h[device];
  }, 0);
  return { tops, total };
}
