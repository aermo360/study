import { ConfirmButton } from "@/components/panel/ConfirmButton";
import { Card, Field } from "@/components/panel/ui";
import { Ga4Mock } from "@/components/tests/Ga4Mock";
import { formatDuration, keyLabel } from "@/lib/tests/grade";
import { HINT_AREAS, KIND_LABEL, QUESTION_KINDS, hasKey, type HintArea, type Question } from "@/lib/tests/model";
import type { TestRow } from "@/lib/tests/data";
import type { TestStats } from "@/lib/tests/stats";
import { addQuestionAction, deleteQuestionAction, moveQuestionDownAction, moveQuestionUpAction, saveQuestionAction } from "../actions";

const AREA_LABEL: Record<HintArea, string> = {
  realtime: "GA4 · Czas rzeczywisty",
  users: "GA4 · Atrybuty użytkownika",
  tech: "GA4 · Technologia",
  acquisition: "GA4 · Pozyskiwanie",
  engagement: "GA4 · Zaangażowanie",
  monetization: "GA4 · Generowanie przychodu",
  explore: "GA4 · Eksploracje",
  none: "Bez makiety (tylko tekst)",
};

const bound = (q: Question, v: number | null) => (v === null ? "" : q.kind === "duration" ? formatDuration(v) : String(v));

function KeyFields({ q }: { q: Question }) {
  if (q.kind === "number" || q.kind === "duration") {
    const ph = q.kind === "duration" ? "np. 1 min 10 s" : "np. 1200";
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={q.kind === "duration" ? "Od (czas)" : "Od"}>
          <input name="min" className="input" defaultValue={bound(q, q.key.min)} placeholder={ph} />
        </Field>
        <Field label={q.kind === "duration" ? "Do (czas)" : "Do"}>
          <input name="max" className="input" defaultValue={bound(q, q.key.max)} placeholder={ph} />
        </Field>
        <p className="text-xs text-muted sm:col-span-2">Dokładna wartość: wpisz to samo w oba pola. Zakres: od–do włącznie. Puste pole = bez granicy z tej strony.</p>
      </div>
    );
  }
  if (q.kind === "text") {
    return (
      <Field label="Akceptowane odpowiedzi (każda w osobnej linii)">
        <textarea name="accept" className="input min-h-20" defaultValue={q.key.accept.join("\n")} placeholder={"desktop\nkomputer"} />
        <span className="text-xs text-muted">Wielkość liter i polskie znaki nie mają znaczenia. Odpowiedź może zawierać wariant (np. „Google Chrome” pasuje do „chrome”).</span>
      </Field>
    );
  }
  if (q.kind === "list") {
    return (
      <Field label="Poprawne pozycje (każda w osobnej linii, warianty jednej pozycji oddziel znakiem |)">
        <textarea name="items" className="input min-h-28" defaultValue={q.key.items.map((g) => g.join(" | ")).join("\n")} placeholder={"United States | USA | Stany Zjednoczone\nIndia | Indie"} />
        <span className="text-xs text-muted">Punkty częściowe: każda trafiona pozycja to 1/{q.count}. Możesz podać więcej pozycji niż pól, np. gdy kolejność w GA4 się zmienia.</span>
      </Field>
    );
  }
  return <p className="text-sm text-muted">Pytanie otwarte: oceniasz ręcznie w zakładce wyników (✓, ½, ✗).</p>;
}

export function QuestionsEditor({ test, stats }: { test: TestRow; stats: TestStats }) {
  return (
    <>
      <Card title="Pytania i klucz" aside="Zmiana klucza od razu przelicza wszystkie wyniki.">
        <ol className="space-y-3">
          {test.questions.map((q, i) => {
            const qs = stats.questions[i];
            return (
              <li key={q.id} id={q.id} className="scroll-mt-24">
                <details className="rounded-xl border border-line bg-paper">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3">
                    <span className="w-6 text-sm font-semibold text-muted">{i + 1}.</span>
                    <span className="min-w-0 flex-1 text-sm text-ink">{q.text}</span>
                    <span className="text-xs text-muted">{KIND_LABEL[q.kind].split(" (")[0]}</span>
                    <span className={`max-w-56 truncate rounded-full px-2 py-0.5 text-xs font-semibold ${hasKey(q) || q.kind === "open" ? "bg-paper-3 text-ink-2" : "bg-sky-soft text-sky"}`} title={keyLabel(q)}>
                      {keyLabel(q)}
                    </span>
                    {q.hint && <span title="Ma podpowiedź">💡</span>}
                  </summary>
                  <form action={saveQuestionAction} className="grid min-w-0 grid-cols-1 gap-4 border-t border-line px-4 py-4">
                    <input type="hidden" name="id" value={test.id} />
                    <input type="hidden" name="qid" value={q.id} />
                    <Field label="Treść pytania">
                      <textarea name="text" className="input min-h-16" defaultValue={q.text} maxLength={400} required />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
                      <Field label="Typ odpowiedzi">
                        <select name="kind" className="input" defaultValue={q.kind}>
                          {QUESTION_KINDS.map((k) => (
                            <option key={k} value={k}>
                              {KIND_LABEL[k]}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Pól (lista)">
                        <input name="count" type="number" min={1} max={10} className="input" defaultValue={q.count} />
                      </Field>
                      <Field label="Punkty">
                        <input name="points" className="input" defaultValue={q.points} inputMode="decimal" />
                      </Field>
                      <Field label="Uwaga pod pytaniem">
                        <input name="note" className="input" defaultValue={q.note} maxLength={200} placeholder="np. kwota w USD" />
                      </Field>
                    </div>
                    <div className="min-w-0 rounded-xl bg-paper-2 p-4">
                      <div className="mb-3 text-xs font-semibold text-ink-2">Klucz</div>
                      <KeyFields q={q} />
                      {qs?.numbers && (
                        <p className="mt-2 text-xs text-muted">
                          Odpowiedzi studentów: {qs.numbers.n}, od {bound(q, qs.numbers.min)} do {bound(q, qs.numbers.max)}, mediana {bound(q, qs.numbers.median)}.
                        </p>
                      )}
                      <p className="mt-2 text-xs text-muted">Po zmianie typu zapisz pytanie, żeby zobaczyć pola klucza dla nowego typu.</p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-paper-2 p-4">
                      <div className="mb-3 text-xs font-semibold text-ink-2">Podpowiedź „Gdzie to znaleźć?”</div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Ścieżka w menu (oddziel →)" className="sm:col-span-2">
                          <input name="path" className="input" defaultValue={q.hint?.path.join(" → ") ?? ""} placeholder="Raporty → Cykl życia → Pozyskiwanie → Pozyskiwanie ruchu" />
                        </Field>
                        <Field label="Makieta">
                          <select name="area" className="input" defaultValue={q.hint?.area ?? "none"}>
                            {HINT_AREAS.map((a) => (
                              <option key={a} value={a}>
                                {AREA_LABEL[a]}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Zakres dat (opcjonalnie)">
                          <input name="dates" className="input" defaultValue={q.hint?.dates ?? ""} placeholder="np. Ostatnie 90 dni" />
                        </Field>
                        <Field label="Wymiar w pierwszej kolumnie (opcjonalnie)">
                          <input name="dimension" className="input" defaultValue={q.hint?.dimension ?? ""} placeholder="np. Medium sesji" />
                        </Field>
                        <Field label="Kolumna albo karta z odpowiedzią (opcjonalnie)">
                          <input name="metric" className="input" defaultValue={q.hint?.metric ?? ""} placeholder="np. Sesje" />
                        </Field>
                        <Field label="Wskazówka" className="sm:col-span-2">
                          <textarea name="tip" className="input min-h-16" defaultValue={q.hint?.tip ?? ""} maxLength={600} />
                        </Field>
                      </div>
                      {q.hint && q.hint.area !== "none" && (
                        <div className="mt-4 max-w-xl">
                          <div className="mb-2 text-xs font-semibold text-ink-2">Tak widzi to student:</div>
                          <Ga4Mock hint={q.hint} />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Zapisz pytanie
                      </button>
                      <button type="submit" formAction={moveQuestionUpAction} formNoValidate className="btn btn-ghost btn-sm" disabled={i === 0}>
                        ↑ Wyżej
                      </button>
                      <button type="submit" formAction={moveQuestionDownAction} formNoValidate className="btn btn-ghost btn-sm" disabled={i === test.questions.length - 1}>
                        ↓ Niżej
                      </button>
                      <span className="flex-1" />
                      <ConfirmButton formAction={deleteQuestionAction} message="Usunąć to pytanie? Odpowiedzi na nie przestaną się liczyć do wyniku.">
                        Usuń pytanie
                      </ConfirmButton>
                    </div>
                  </form>
                </details>
              </li>
            );
          })}
        </ol>
        <form action={addQuestionAction} className="mt-4">
          <input type="hidden" name="id" value={test.id} />
          <button type="submit" className="btn btn-secondary btn-sm">
            + Dodaj pytanie
          </button>
        </form>
      </Card>
    </>
  );
}
