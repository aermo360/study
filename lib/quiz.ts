/** Dane quizu ze slajdu: propsy komponentu to napisy (MDX blokuje wyrażenia JS), więc parsujemy je tutaj. */

export type QuizData = {
  answers: string[];
  /** Indeks poprawnej odpowiedzi albo -1, gdy `correct` nie wskazuje żadnej. */
  correct: number;
};

/** `answers` = "A|B|C", `correct` = numer poprawnej odpowiedzi liczony od 1. */
export function parseQuiz(answers: string, correct: string): QuizData {
  const list = answers
    .split("|")
    .map((a) => a.trim())
    .filter(Boolean);
  const n = Number.parseInt(correct, 10);
  return { answers: list, correct: Number.isInteger(n) && n >= 1 && n <= list.length ? n - 1 : -1 };
}

/** Dzieli tekst na zwykłe fragmenty i `kod` w odwrotnych apostrofach (odpowiedziami bywają znaczniki). */
export function splitCode(text: string): { code: boolean; text: string }[] {
  return text
    .split(/(`[^`]+`)/)
    .filter(Boolean)
    .map((part) => (part.startsWith("`") && part.endsWith("`") && part.length > 2 ? { code: true, text: part.slice(1, -1) } : { code: false, text: part }));
}
