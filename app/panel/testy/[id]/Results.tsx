import Link from "next/link";
import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { Card, Empty } from "@/components/panel/ui";
import { VERDICT } from "@/components/tests/verdict";
import { formatDuration, formatNumber, keyLabel } from "@/lib/tests/grade";
import type { Answers } from "@/lib/tests/model";
import type { TestRow } from "@/lib/tests/data";
import type { TestStats } from "@/lib/tests/stats";
import { formatWarsaw } from "@/lib/time";
import { acceptAnswerAction, deleteSubmissionAction, overrideAction } from "../actions";

const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);

function answerText(v: Answers[string] | undefined) {
  if (Array.isArray(v)) return v.filter((x) => x.trim()).join(" · ");
  return (v ?? "").trim();
}

export function Results({ test, stats }: { test: TestRow; stats: TestStats }) {
  const fmt = (kind: string, n: number) => (kind === "duration" ? formatDuration(n) : formatNumber(n));
  return (
    <>
      <Card
        title="Pytania"
        aside={
          stats.submissions.length ? (
            <a className="link" href={`/panel/testy/${test.id}/csv`}>
              Pobierz CSV
            </a>
          ) : undefined
        }
      >
        {stats.submissions.length === 0 ? (
          <Empty>Nikt jeszcze nie wysłał odpowiedzi. Wyślij studentom link z góry strony.</Empty>
        ) : (
          <ol className="divide-y divide-line">
            {stats.questions.map((qs, i) => {
              const q = qs.question;
              const width = qs.correct === null ? 0 : Math.round(qs.correct * 100);
              return (
                <li key={q.id}>
                  <details className="group py-3">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                      <span className="w-6 text-sm font-semibold text-muted">{i + 1}.</span>
                      <span className="min-w-0 flex-1 text-sm text-ink">{q.text}</span>
                      <span className="flex w-40 items-center gap-2" title="Udział poprawnych wśród ocenionych odpowiedzi">
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-3">
                          <span className="block h-full rounded-full bg-moss" style={{ width: `${width}%` }} />
                        </span>
                        <span className="num w-10 text-right text-sm font-semibold">{qs.keyed || qs.graded ? pct(qs.correct) : "—"}</span>
                      </span>
                      <span className="w-24 text-right text-xs text-muted">
                        {qs.answered} odp. · 💡 {qs.hints}
                      </span>
                      {!qs.keyed && q.kind !== "open" && <span className="rounded-full bg-sky-soft px-2 py-0.5 text-xs font-semibold text-sky">bez klucza</span>}
                    </summary>
                    <div className="mt-3 grid gap-4 pl-9 sm:grid-cols-[1fr_auto]">
                      <div>
                        <div className="mb-2 text-xs font-semibold text-ink-2">Najczęstsze odpowiedzi</div>
                        {qs.buckets.length === 0 ? (
                          <p className="text-sm text-muted">Brak odpowiedzi.</p>
                        ) : (
                          <ul className="space-y-1">
                            {qs.buckets.map((b) => (
                              <li key={b.label} className="flex items-center gap-2 text-sm">
                                <span className="num w-7 text-right font-semibold text-muted">{b.count}×</span>
                                <span className={`min-w-0 flex-1 truncate ${b.accepted ? "text-moss" : "text-ink"}`}>
                                  {b.accepted ? "✓ " : ""}
                                  {b.label}
                                </span>
                                {!b.accepted && q.kind !== "open" && (
                                  <form action={acceptAnswerAction}>
                                    <input type="hidden" name="id" value={test.id} />
                                    <input type="hidden" name="qid" value={q.id} />
                                    <input type="hidden" name="value" value={b.label} />
                                    <button type="submit" className="btn btn-ghost btn-sm" title={q.kind === "number" || q.kind === "duration" ? "Rozszerz zakres klucza o tę wartość" : "Dodaj do akceptowanych odpowiedzi"}>
                                      Uznaj
                                    </button>
                                  </form>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="text-sm sm:w-64">
                        <div className="mb-2 text-xs font-semibold text-ink-2">Klucz</div>
                        <p className={qs.keyed ? "text-ink" : "text-muted"}>{keyLabel(q)}</p>
                        {qs.numbers && (
                          <p className="mt-2 text-muted">
                            Odpowiedzi: od {fmt(q.kind, qs.numbers.min)} do {fmt(q.kind, qs.numbers.max)}, mediana {fmt(q.kind, qs.numbers.median)}
                          </p>
                        )}
                        <Link href={`?tab=pytania#${q.id}`} className="link mt-2 inline-block">
                          Zmień klucz
                        </Link>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <Card title="Odpowiedzi osób" aside={stats.submissions.length ? `${stats.submissions.length} osób` : undefined}>
        {stats.submissions.length === 0 ? (
          <Empty>Tu pojawi się każda wysłana odpowiedź z imieniem, wynikiem i ręczną oceną.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {[...stats.submissions]
              .sort((a, b) => (b.grade.pct ?? -1) - (a.grade.pct ?? -1))
              .map((s) => (
                <li key={s.id}>
                  <details className="py-3">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                      <span className="min-w-0 flex-1 font-semibold">{s.name}</span>
                      {s.grade.pending > 0 && <span className="rounded-full bg-sky-soft px-2 py-0.5 text-xs font-semibold text-sky">do oceny: {s.grade.pending}</span>}
                      <span className="text-xs text-muted">💡 {s.hintsUsed.length}</span>
                      <span className="text-xs text-muted">{formatWarsaw(s.createdAt)}</span>
                      <span className="num w-28 text-right text-sm">
                        {formatNumber(s.grade.earned)}/{formatNumber(s.grade.max)} pkt
                      </span>
                      <span className="num w-14 text-right font-display text-xl">{s.grade.pct === null ? "—" : `${Math.round(s.grade.pct)}%`}</span>
                    </summary>
                    <ol className="mt-3 space-y-1.5">
                      {test.questions.map((q, qi) => {
                        const g = s.grade.items[qi];
                        return (
                          <li key={q.id} className="flex flex-wrap items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-paper-2">
                            <span className="w-6 text-muted">{qi + 1}.</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs text-muted">{q.text}</span>
                              <span className="block text-ink">{answerText(s.answers[q.id]) || <span className="text-muted">brak</span>}</span>
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${VERDICT[g.verdict].cls}`} title={g.manual ? "Ocena ręczna" : "Ocena z klucza"}>
                              {VERDICT[g.verdict].label}
                              {g.manual ? " · ręcznie" : ""}
                            </span>
                            <form action={overrideAction} className="flex gap-1">
                              <input type="hidden" name="id" value={test.id} />
                              <input type="hidden" name="sid" value={s.id} />
                              <input type="hidden" name="qid" value={q.id} />
                              <button type="submit" name="share" value="1" className="btn btn-ghost btn-sm" title="Uznaj za poprawną">
                                ✓
                              </button>
                              <button type="submit" name="share" value="0.5" className="btn btn-ghost btn-sm" title="Pół punktu">
                                ½
                              </button>
                              <button type="submit" name="share" value="0" className="btn btn-ghost btn-sm" title="Uznaj za błędną">
                                ✗
                              </button>
                              {g.manual && (
                                <button type="submit" name="share" value="auto" className="btn btn-ghost btn-sm" title="Wróć do oceny z klucza">
                                  ↺
                                </button>
                              )}
                            </form>
                          </li>
                        );
                      })}
                    </ol>
                    <form action={deleteSubmissionAction} className="mt-3 text-right">
                      <input type="hidden" name="id" value={test.id} />
                      <input type="hidden" name="sid" value={s.id} />
                      <ConfirmButton message={`Usunąć odpowiedzi osoby „${s.name}”? Tego nie da się cofnąć.`}>Usuń te odpowiedzi</ConfirmButton>
                    </form>
                  </details>
                </li>
              ))}
          </ul>
        )}
      </Card>
    </>
  );
}
