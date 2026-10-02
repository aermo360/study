"use client";

import { parseQuiz, splitCode } from "@/lib/quiz";
import { useSyncedState } from "./useSyncedState";

const Rich = ({ text }: { text: string }) => (
  <>{splitCode(text).map((part, i) => (part.code ? <code key={i}>{part.text}</code> : part.text))}</>
);

/**
 * Pytanie z odpowiedziami do kliknięcia: `answers` = "A|B|C", `correct` = numer poprawnej (od 1),
 * `why` = jedno zdanie wyjaśnienia. Fragmenty w `odwrotnych apostrofach` stają się kodem.
 * Odpowiedzi to przyciski, więc klik nie przełącza slajdu. W druku widać poprawną odpowiedź.
 */
export function Quiz({ question, answers, correct, why }: { question: string; answers: string; correct: string; why?: string }) {
  const quiz = parseQuiz(answers, correct);
  const [picked, setPicked] = useSyncedState<number | null>(`quiz:${question}`, null);
  const done = picked !== null;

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
            data-correct={i === quiz.correct ? "" : undefined}
            data-state={!done ? undefined : i === quiz.correct ? "ok" : i === picked ? "bad" : "dim"}
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
          >
            <span className="qz__letter">{String.fromCharCode(65 + i)}</span>
            <span>
              <Rich text={answer} />
            </span>
          </button>
        ))}
      </div>
      <p className="qz__why" aria-live="polite">
        {why && <Rich text={why} />}
      </p>
      <button type="button" className="qz__reset" onClick={() => setPicked(null)}>
        Jeszcze raz
      </button>
    </div>
  );
}
