/**
 * Typy zadań gry „Bitwa o <body>”. Treść jest w lib/game/tasks/*.ts (kod w repo, nie w bazie).
 * Do przeglądarki trafia tylko PublicTask (lib/game/public.ts): bez klucza, wyjaśnień i rozwiązań.
 *
 * Tekst w polach `prompt`, `explain`, `whyWrong` itd. to prosty markdown: `kod` w odwrotnych apostrofach
 * i **pogrubienie**. Nic więcej (renderuje go components/game/Rich.tsx).
 */

export const WORLD_IDS = [1, 2, 3, 4, 5, 6, 7] as const;
export type WorldId = (typeof WORLD_IDS)[number];
export const BOSS_WORLD: WorldId = 7;

/** Fragment strony do podglądu w ramce (jak CodeDemo na slajdach). */
export type Snippet = { html: string; css?: string };

export type SlideRef = { deck: string; /** numer slajdu od 1, jak w adresie /s/<deck>#N */ index: number };

type Base = {
  id: string;
  world: WorldId;
  difficulty: 1 | 2 | 3;
  /** Szacowany czas przeciętnego studenta, w minutach (suma pilnowana testem). */
  minutes: number;
  prompt: string;
  /** Tagi pojęć (np. `alt`, `box-sizing`): mapa opanowania i dobór rewanżu. */
  concepts: string[];
  /** Dlaczego poprawna odpowiedź jest poprawna. 1–3 zdania. */
  explain: string;
  slide: SlideRef;
  /** Żart na błąd. Zawsze idzie przed wyjaśnieniem, nigdy zamiast. */
  roasts?: string[];
  /** Podgląd „zobacz na żywo” po odpowiedzi: dobry kod i (opcjonalnie) zły. */
  live?: { good: Snippet; bad?: Snippet; goodLabel?: string; badLabel?: string };
  /** Zadanie tylko do puli rewanżów (nie w głównej kolejce świata). */
  rematch?: boolean;
  /** Podgląd strony obok pytania (np. „wybierz najlepszy alt”). */
  preview?: Snippet;
};

/** ABCD, jedna próba. */
export type QuizTask = Base & {
  type: "quiz";
  options: string[];
  answer: number;
  /** Wyjaśnienie dla każdej błędnej opcji (klucz = indeks opcji). */
  whyWrong: Record<number, string>;
};

/** Fakt czy fejk: seria stwierdzeń na czas. */
export type SwipeTask = Base & {
  type: "swipe";
  seconds: number;
  statements: { text: string; fact: boolean; why: string }[];
};

/** Połącz pary. Lewa kolumna stała, prawa przetasowana. */
export type MatchTask = Base & {
  type: "match";
  pairs: { left: string; right: string }[];
};

/** Ułóż linie kodu we właściwej kolejności. `lines` = kolejność poprawna. */
export type OrderTask = Base & {
  type: "order";
  lines: string[];
};

/** Luki w kodzie: `[[0]]`, `[[1]]` … w `code`. */
export type ClozeTask = Base & {
  type: "cloze";
  code: string;
  gaps: { accept: string[]; options?: string[]; why: string }[];
};

/** Kliknij linie z błędem. */
export type SpotTask = Base & {
  type: "spot";
  lines: string[];
  /** Indeksy linii z błędem i wyjaśnienie każdego błędu. */
  bugs: Record<number, string>;
};

/** Policz wartość (px). */
export type NumericTask = Base & {
  type: "numeric";
  answer: number;
  unit: string;
  /** Typowe złe wyniki i co poszło nie tak (klucz = wartość). */
  whyWrong: Record<number, string>;
  fallbackWhy: string;
};

/** Dwa selektory, który wygrywa. */
export type DuelTask = Base & {
  type: "duel";
  /** Kod HTML, na który działają oba selektory. */
  html: string;
  a: string;
  b: string;
  answer: "a" | "b";
  whyWrong: string;
};

/** Emoji-rebus: wpisz tag lub właściwość. */
export type RebusTask = Base & {
  type: "rebus";
  emoji: string;
  accept: string[];
  whyWrong: string;
};

/** Zgadnij kolor: próbka → kod albo kod → próbka. */
export type ColorTask = Base & {
  type: "color";
  mode: "swatch-to-code" | "code-to-swatch";
  /** Kolor pytania (CSS). W trybie code-to-swatch pokazywany jako tekst. */
  color: string;
  options: string[];
  answer: number;
  whyWrong: Record<number, string>;
};

/** Audyt: kliknij problemy na makiecie. Elementy-kandydaci mają atrybut `data-hs="<id>"`. */
export type HotspotTask = Base & {
  type: "hotspot";
  page: Snippet;
  /** Problemy do znalezienia: id → wyjaśnienie. */
  spots: Record<string, string>;
  /** Kandydaci bez problemu (pułapki): id → dlaczego to jest OK. */
  decoys: Record<string, string>;
};

// ---- Zadania z kodem ----------------------------------------------------------

/**
 * Reguła sprawdzania kodu (lib/game/checks.ts). `fail` to komunikat po niezaliczeniu;
 * `{actual}` zastępuje faktyczna wartość z podglądu.
 * `width`: reguła liczona w ramce o tej szerokości (domyślnie 800 px).
 */
export type Rule = { id: string; fail: string; width?: number } & (
  | { kind: "exists"; sel: string }
  | { kind: "absent"; sel: string }
  | { kind: "count"; sel: string; min?: number; max?: number }
  | { kind: "attr"; sel: string; attr: string; pattern?: string }
  | { kind: "text"; sel: string; pattern: string }
  /** Styl wyliczony. `equals` porównuje dokładnie (po normalizacji), `approx` w px z tolerancją. */
  | { kind: "style"; sel: string; prop: string; equals?: string; oneOf?: string[]; not?: string; approx?: number; tolerance?: number }
  /** Położenie dwóch elementów względem siebie. */
  | { kind: "layout"; a: string; b: string; relation: "leftOf" | "above" | "sameTop" | "sameLeft" | "sameWidth" }
  /** Wyrażenie regularne na źródle (np. CSS musi mieć `@media`). */
  | { kind: "source"; in: "html" | "css"; pattern: string; flags?: string; negate?: boolean }
);

export type CodeVariant = "fix" | "mimic" | "flex" | "responsive";

export type CodeTask = Base & {
  type: "code";
  variant: CodeVariant;
  /** Co student edytuje. Druga część jest stała (pokazana tylko do odczytu). */
  edit: "html" | "css" | "both";
  starter: Snippet;
  solution: Snippet;
  rules: Rule[];
  /** Drabinka podpowiedzi: [nazwa właściwości/tagu, szkielet z lukami]. */
  hints: [string, string];
  /** mimic/flex: pokazać cel (render rozwiązania) obok podglądu. */
  showTarget?: boolean;
  /** Szerokości podglądu (responsive: np. [375, 1000]). */
  widths?: number[];
};

/** Snajper: selektor, który trafi dokładnie w elementy oznaczone w `html` atrybutem `data-t`. */
export type SelectorTask = Base & {
  type: "selector";
  /** HTML z `data-t` na celach (usuwane przed wysłaniem do gracza). */
  html: string;
  css?: string;
  solution: string;
  hints: [string, string];
  /** Zabronione fragmenty selektora (np. `:nth`), żeby wymusić użycie klasy. */
  forbid?: string[];
};

export type Task =
  | QuizTask
  | SwipeTask
  | MatchTask
  | OrderTask
  | ClozeTask
  | SpotTask
  | NumericTask
  | DuelTask
  | RebusTask
  | ColorTask
  | HotspotTask
  | CodeTask
  | SelectorTask;

export type TaskType = Task["type"];

/** Typ zadania w sensie „mechaniki” do zasady różnorodności (warianty kodu liczą się osobno). */
export function mechanic(task: Task): string {
  return task.type === "code" ? `code:${task.variant}` : task.type;
}

/** Jedna próba: błąd kończy zadanie. */
export const SINGLE_SHOT: ReadonlySet<TaskType> = new Set(["quiz", "duel", "color"]);
export const CODE_TYPES: ReadonlySet<TaskType> = new Set(["code", "selector"]);

export type World = {
  id: WorldId;
  name: string;
  emoji: string;
  deck: string;
  tagline: string;
};

export const WORLDS: World[] = [
  { id: 1, name: "Szkielet", emoji: "🦴", deck: "html-cw-1", tagline: "Bez szkieletu strona to galareta." },
  { id: 2, name: "Linki i obrazy", emoji: "🔗", deck: "html-cw-2", tagline: "Klikalne, widoczne, z alt-em." },
  { id: 3, name: "Pierwszy CSS", emoji: "🎨", deck: "html-w-1", tagline: "Od gołego HTML do czegoś, co da się pokazać." },
  { id: 4, name: "Pudełka", emoji: "📦", deck: "html-cw-5", tagline: "Wszystko jest pudełkiem. Wszystko." },
  { id: 5, name: "Flex i telefon", emoji: "📱", deck: "html-cw-6", tagline: "Układ, który nie rozpada się na telefonie." },
  { id: 6, name: "Dla ludzi i Google", emoji: "🧑‍🦯", deck: "html-w-3", tagline: "Strona dla czytnika ekranu, Google i człowieka." },
  { id: 7, name: "Boss: Zupa z divów", emoji: "🍲", deck: "html-w-3", tagline: "Jedna strona, sto divów, zero litości." },
];

export function worldById(id: number): World | undefined {
  return WORLDS.find((w) => w.id === id);
}
