/** Statystyki testu dla prowadzącego: czyste funkcje na pytaniach i odpowiedziach (bez bazy). */
import { answerBuckets, gradeSubmission, numericSummary, type AnswerBucket, type NumericSummary } from "./grade";
import { hasKey, type Answers, type Overrides, type Question, type SubmissionGrade } from "./model";

export type SubmissionIn = { id: number; name: string; answers: Answers; overrides: Overrides; hintsUsed: string[]; createdAt: Date };
export type GradedSubmission = SubmissionIn & { grade: SubmissionGrade };

export type QuestionStats = {
  question: Question;
  keyed: boolean;
  answered: number;
  /** Udział poprawnych wśród ocenionych (0–1), null gdy nic nie oceniono. */
  correct: number | null;
  graded: number;
  pending: number;
  hints: number;
  buckets: AnswerBucket[];
  numbers: NumericSummary | null;
};

export type TestStats = {
  submissions: GradedSubmission[];
  questions: QuestionStats[];
  avgPct: number | null;
  medianPct: number | null;
  noKey: number;
  pending: number;
};

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function testStats(questions: Question[], subs: SubmissionIn[]): TestStats {
  const submissions = subs.map((s) => ({ ...s, grade: gradeSubmission(questions, s.answers, s.overrides) }));
  const pcts = submissions.map((s) => s.grade.pct).filter((p): p is number => p !== null);
  const qstats = questions.map((q, qi): QuestionStats => {
    const all = submissions.map((s) => s.answers[q.id]);
    const items = submissions.map((s) => s.grade.items[qi]);
    const graded = items.filter((i) => i.share !== null);
    return {
      question: q,
      keyed: hasKey(q),
      answered: items.filter((i) => i.verdict !== "empty").length,
      correct: graded.length ? graded.reduce((s, i) => s + (i.share ?? 0), 0) / graded.length : null,
      graded: graded.length,
      pending: items.filter((i) => i.verdict === "pending").length,
      hints: submissions.filter((s) => s.hintsUsed.includes(q.id)).length,
      buckets: answerBuckets(q, all, 8),
      numbers: numericSummary(q, all),
    };
  });
  return {
    submissions,
    questions: qstats,
    avgPct: pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10 : null,
    medianPct: median(pcts),
    noKey: questions.filter((q) => q.kind !== "open" && !hasKey(q)).length,
    pending: submissions.reduce((s, x) => s + x.grade.pending, 0),
  };
}
