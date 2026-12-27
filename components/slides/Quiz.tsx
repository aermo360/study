"use client";

import { useEffect, useState } from "react";
import { revealQuiz } from "@/app/s/quiz-action";
import { parseQuiz, splitCode } from "@/lib/quiz";
import { useSyncedState } from "./useSyncedState";

const Rich = ({ text }: { text: string }) => (
  <>{splitCode(text).map((part, i) => (part.code ? <code key={i}>{part.text}</code> : part.text))}</>
);

/**
 * Pytanie z odpowiedziami do kliknięcia: `answers` = "A|B|C", `correct` = numer poprawnej (od 1),
 * `why` = jedno zdanie wyjaśnienia. Fragmenty w `odwrotnych apostrofach` stają się kodem.
 * Odpowiedzi to przyciski, więc klik nie przełącza slajdu. W druku widać poprawną odpowiedź.
 * Bez logowania klucz przychodzi zaszyfrowany (`sealed`, SealedQuiz.tsx) i otwiera go serwer po kliknięciu.
 */
export function Quiz({ question, answers, correct, why, sealed }: { question: string; answers: string; correct?: string; why?: string; sealed?: string }) {
  const quiz = parseQuiz(answers, correct ?? "");
  const [picked, setPicked] = useSyncedState<number | null>(`quiz:${question}`, null);
  const [opened, setOpened] = useState<{ correct: number; why?: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = sealed ? opened : { correct: quiz.correct, why };
  const done = picked !== null && key !== null;

  useEffect(() => {
    if (!sealed || picked === null || opened) return;
    let cancelled = false;
    revealQuiz(sealed).then(
      (k) => {
        if (cancelled) return;
        setOpened(k);
        setFailed(!k);
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [sealed, picked, opened]);

  return (
    <div className="qz" data-done={done ? "" : undefined}>
      <p className="qz__q">
        <Rich text={question} />
      </p>
      <div className="qz__answers" role="group" aria-label="Odpowiedzi">
        {quiz.answers.map((answer, i) => (
          <button
            key={i}
            type="button"
            className="qz__a"
            data-correct={key && i === key.correct ? "" : undefined}
            data-state={!done ? undefined : i === key.correct ? "ok" : i === picked ? "bad" : "dim"}
            aria-pressed={picked === i}
            onClick={() => {
              setFailed(false);
              setPicked(i);
            }}
          >
            <span className="qz__letter">{String.fromCharCode(65 + i)}</span>
            <span>
              <Rich text={answer} />
            </span>
          </button>
        ))}
      </div>
      <p className="qz__why" aria-live="polite" data-error={failed && !done ? "" : undefined}>
        {failed && !done ? "Nie udało się sprawdzić odpowiedzi. Sprawdź internet i kliknij jeszcze raz." : key?.why && <Rich text={key.why} />}
      </p>
      <button type="button" className="qz__reset" onClick={() => setPicked(null)}>
        Jeszcze raz
      </button>
    </div>
  );
}
