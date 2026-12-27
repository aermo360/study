"use server";

import { openQuiz, type QuizKey } from "@/lib/quiz-seal";

/** Klucz pytania ze slajdu, po kliknięciu odpowiedzi. Dostępne bez logowania, jak sama prezentacja. */
export async function revealQuiz(sealed: unknown): Promise<QuizKey | null> {
  return typeof sealed === "string" && sealed.length < 8000 ? openQuiz(sealed) : null;
}
