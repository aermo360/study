/**
 * Testy z pytaniami otwartymi (zakładka „Testy” w panelu, publiczny link /t/<id>).
 * Pytania i klucz są w jednym JSON-ie testu, żeby prowadzący mógł zmieniać klucz w dowolnej chwili:
 * ocena liczy się przy każdym odczycie, więc zmiana klucza od razu przelicza wszystkie odpowiedzi.
 */
import { z } from "zod";

export const QUESTION_KINDS = ["number", "duration", "text", "list", "open"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export const KIND_LABEL: Record<QuestionKind, string> = {
  number: "Liczba (dokładna albo zakres)",
  duration: "Czas (np. 1 min 20 s)",
  text: "Tekst (akceptowane odpowiedzi)",
  list: "Lista kilku pozycji",
  open: "Otwarte (oceniasz ręcznie)",
};

/** Obszar GA4 w makiecie podpowiedzi. */
export const HINT_AREAS = ["realtime", "users", "tech", "acquisition", "engagement", "monetization", "explore", "none"] as const;
export type HintArea = (typeof HINT_AREAS)[number];

const short = (n: number) => z.string().trim().max(n);

export const hintSchema = z.object({
  /** Ścieżka w menu, np. ["Raporty", "Cykl życia", "Pozyskiwanie", "Pozyskiwanie ruchu"]. */
  path: z.array(short(60)).max(6).default([]),
  area: z.enum(HINT_AREAS).default("none"),
  /** Wymiar do wybrania w pierwszej kolumnie tabeli (opcjonalnie). */
  dimension: short(60).default(""),
  /** Kolumna z odpowiedzią (opcjonalnie). */
  metric: short(80).default(""),
  /** Zakres dat do ustawienia w prawym górnym rogu (opcjonalnie). */
  dates: short(40).default(""),
  tip: short(600).default(""),
});
export type Hint = z.infer<typeof hintSchema>;

export const keySchema = z.object({
  /** number/duration: zakres włącznie (sekundy dla czasu). null = nie ustawiono. */
  min: z.number().finite().nullable().default(null),
  max: z.number().finite().nullable().default(null),
  /** text: akceptowane warianty. list: każda pozycja to grupa wariantów. */
  accept: z.array(short(120)).max(50).default([]),
  items: z.array(z.array(short(120)).max(20)).max(30).default([]),
});
export type Key = z.infer<typeof keySchema>;

export const questionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,24}$/),
  text: short(400).min(1),
  kind: z.enum(QUESTION_KINDS),
  /** list: ile pól do wpisania. */
  count: z.number().int().min(1).max(10).default(1),
  points: z.number().min(0).max(10).default(1),
  /** Krótka uwaga pod pytaniem dla piszącego (np. „podaj w USD”). */
  note: short(200).default(""),
  key: keySchema.default({ min: null, max: null, accept: [], items: [] }),
  hint: hintSchema.nullable().default(null),
});
export type Question = z.infer<typeof questionSchema>;

export const questionsSchema = z.array(questionSchema).max(80);

/** Odpowiedzi: tekst albo lista tekstów (pytanie typu list). */
export type Answers = Record<string, string | string[]>;
/** Ręczna ocena prowadzącego: 0–1 (udział punktów) dla pytania. */
export type Overrides = Record<string, number>;

export type Verdict = "ok" | "partial" | "wrong" | "empty" | "pending";

export type QuestionGrade = {
  id: string;
  verdict: Verdict;
  /** Zdobyty udział 0–1 (null, gdy czeka na ocenę). */
  share: number | null;
  earned: number;
  max: number;
  manual: boolean;
};

export type SubmissionGrade = {
  items: QuestionGrade[];
  earned: number;
  /** Maksimum z pytań, które da się już ocenić. */
  max: number;
  /** Maksimum ze wszystkich pytań. */
  total: number;
  pending: number;
  pct: number | null;
};

/** Czy pytanie ma ustawiony klucz (da się je ocenić automatycznie). */
export function hasKey(q: Question): boolean {
  switch (q.kind) {
    case "number":
    case "duration":
      return q.key.min !== null || q.key.max !== null;
    case "text":
      return q.key.accept.some((a) => a.trim());
    case "list":
      return q.key.items.some((g) => g.some((a) => a.trim()));
    case "open":
      return false;
  }
}

/** Pytanie wysyłane do przeglądarki piszącego: bez klucza; podpowiedź tylko, gdy prowadzący je włączył. */
export type PublicQuestion = Omit<Question, "key">;

export function toPublic(q: Question, showHints: boolean): PublicQuestion {
  const { key: _key, ...rest } = q;
  void _key;
  return { ...rest, hint: showHints ? rest.hint : null };
}

/** Wynik pokazywany piszącemu, gdy prowadzący włączył „pokaż wyniki”. */
export type PublicResult = {
  earned: number;
  max: number;
  total: number;
  pending: number;
  pct: number | null;
  items: { id: string; verdict: Verdict; earned: number; max: number; key: string }[];
};
