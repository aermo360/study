import { parseQuiz } from "@/lib/quiz";
import { sealQuiz } from "@/lib/quiz-seal";
import { Quiz } from "./Quiz";

/** Quiz dla osób bez logowania: poprawna odpowiedź i wyjaśnienie nie trafiają do kodu strony (serwer daje je po kliknięciu). */
export function SealedQuiz({ question, answers, correct, why }: { question: string; answers: string; correct: string; why?: string }) {
  return <Quiz question={question} answers={answers} sealed={sealQuiz({ correct: parseQuiz(answers, correct).correct, why })} />;
}
