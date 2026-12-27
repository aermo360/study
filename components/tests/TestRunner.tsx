"use client";

/**
 * Wypełnianie testu pod publicznym linkiem: imię → pytania po jednym (pasek postępu, kropki do skakania, Enter = dalej)
 * → przegląd → wysłanie. Szkic odpowiedzi jest w localStorage, więc odświeżenie strony nic nie gubi; po wysłaniu
 * przeglądarka pamięta token, żeby pokazać własne odpowiedzi i wynik, gdy prowadzący go odsłoni.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { myResult, submitTest, type MyResult } from "@/app/t/actions";
import { formatDuration, formatNumber, isEmptyAnswer, parseDuration, parseNumber } from "@/lib/tests/grade";
import type { PublicQuestion } from "@/lib/tests/model";
import { Ga4Mock } from "./Ga4Mock";
import { VERDICT } from "./verdict";

type Value = string | string[];
type Draft = { name: string; answers: Record<string, Value>; idx: number; hints: string[] };


function listOf(v: Value | undefined, n: number): string[] {
  const arr = Array.isArray(v) ? v : v ? [v] : [];
  return Array.from({ length: n }, (_, i) => arr[i] ?? "");
}

function preview(q: PublicQuestion, v: Value | undefined): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  if (q.kind === "number") {
    const n = parseNumber(s);
    return n === null ? "Nie widzę tu liczby. Wpisz ją cyframi." : `Rozpoznano: ${formatNumber(n)}`;
  }
  if (q.kind === "duration") {
    const n = parseDuration(s);
    return n === null ? "Nie rozpoznaję czasu. Wpisz np. 1 min 20 s." : `Rozpoznano: ${formatDuration(n)}`;
  }
  return null;
}

function answerText(v: Value | undefined): string {
  if (Array.isArray(v)) return v.filter((x) => x.trim()).join(", ");
  return (v ?? "").trim();
}

type Props = { shareId: string; intro: string; questions: PublicQuestion[]; isOpen: boolean };

const noSubscribe = () => () => {};

function loadDraft(key: string, n: number): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
    if (d) return { name: d.name ?? "", answers: d.answers ?? {}, idx: Math.min(Math.max(0, d.idx ?? 0), Math.max(0, n - 1)), hints: d.hints ?? [] };
  } catch {
    // uszkodzony szkic: zaczynamy od zera
  }
  return { name: "", answers: {}, idx: 0, hints: [] };
}

/** Szkic i token zna tylko przeglądarka, więc test renderujemy dopiero po stronie klienta. */
export function TestRunner(props: Props) {
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  return isClient ? <Runner {...props} /> : <div className="py-20 text-center text-muted">Ładowanie…</div>;
}

function Runner({ shareId, intro, questions, isOpen }: Props) {
  const draftKey = `study-test:${shareId}:draft`;
  const tokenKey = `study-test:${shareId}:token`;
  const [initial] = useState(() => ({ token: localStorage.getItem(tokenKey), draft: loadDraft(draftKey, questions.length) }));
  const [phase, setPhase] = useState<"intro" | "q" | "review" | "done">(initial.token ? "done" : "intro");
  const [name, setName] = useState(initial.draft.name);
  const [answers, setAnswers] = useState<Record<string, Value>>(initial.draft.answers);
  const [idx, setIdx] = useState(initial.draft.idx);
  const [hints, setHints] = useState<string[]>(initial.draft.hints);
  const [openHint, setOpenHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [mine, setMine] = useState<MyResult | null>(null);
  const [token, setToken] = useState<string | null>(initial.token);
  const [reload, setReload] = useState(0);
  const firstInput = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (phase === "done") return;
    localStorage.setItem(draftKey, JSON.stringify({ name, answers, idx, hints } satisfies Draft));
  }, [phase, draftKey, name, answers, idx, hints]);

  useEffect(() => {
    if (phase !== "done" || !token) return;
    let live = true;
    void myResult(shareId, token).then((r) => {
      if (live) setMine(r);
    });
    return () => {
      live = false;
    };
  }, [phase, token, shareId, reload]);

  const q = questions[idx];
  useEffect(() => {
    if (phase === "q") firstInput.current?.focus();
  }, [phase, idx]);

  const answered = useMemo(() => questions.filter((x) => !isEmptyAnswer(answers[x.id])).length, [questions, answers]);
  const setValue = (id: string, v: Value) => setAnswers((a) => ({ ...a, [id]: v }));
  const go = (n: number) => {
    setOpenHint(null);
    if (n >= questions.length) setPhase("review");
    else setIdx(Math.max(0, n));
  };

  function toggleHint(id: string) {
    setOpenHint((cur) => (cur === id ? null : id));
    setHints((h) => (h.includes(id) ? h : [...h, id]));
  }

  async function send() {
    setError(null);
    setSending(true);
    const res = await submitTest(shareId, { name, answers, hintsUsed: hints });
    setSending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    localStorage.setItem(tokenKey, res.token);
    localStorage.removeItem(draftKey);
    setToken(res.token);
    setPhase("done");
  }

  function restart() {
    if (!confirm("Wypełnić test od nowa? Twoje wysłane odpowiedzi zostaną u prowadzącego, tu zaczniesz pusty test.")) return;
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(draftKey);
    setToken(null);
    setMine(null);
    setAnswers({});
    setHints([]);
    setIdx(0);
    setName("");
    setPhase("intro");
  }

  const onEnter = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      go(idx + 1);
    }
  };

  // ---- Po wysłaniu ----
  if (phase === "done") {
    const res = mine && mine.ok ? mine.result : null;
    return (
      <div className="rise">
        <div className="card p-6 sm:p-8">
          <div className="text-4xl" aria-hidden>
            ✅
          </div>
          <h2 className="font-display mt-3 text-3xl">Odpowiedzi wysłane</h2>
          <p className="mt-2 text-muted">
            {mine && mine.ok ? <>Dziękujemy, {mine.name}. </> : null}
            {res ? "Prowadzący odsłonił wyniki, poniżej widzisz swoją ocenę." : "Wynik zobaczysz tutaj, gdy prowadzący go odsłoni. Ten link zapamięta Twoje odpowiedzi w tej przeglądarce."}
          </p>
          {res && (
            <div className="mt-5 flex flex-wrap items-end gap-6">
              <div>
                <div className="font-display text-5xl text-ink">{res.pct === null ? "—" : `${res.pct}%`}</div>
                <div className="text-sm text-muted">
                  {formatNumber(res.earned)} z {formatNumber(res.max)} pkt{res.pending ? ` · ${res.pending} pyt. czeka na ocenę` : ""}
                </div>
              </div>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            {token && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReload((n) => n + 1)}>
                Odśwież wynik
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={restart}>
              Wypełnij od nowa
            </button>
          </div>
        </div>
        {mine && mine.ok && (
          <ol className="mt-6 space-y-3">
            {questions.map((x, i) => {
              const item = res?.items.find((it) => it.id === x.id);
              return (
                <li key={x.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-ink">
                      {i + 1}. {x.text}
                    </div>
                    {item && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${VERDICT[item.verdict].cls}`}>{VERDICT[item.verdict].label}</span>}
                  </div>
                  <div className="mt-1 text-sm text-ink-2">Twoja odpowiedź: {answerText(mine.answers[x.id]) || <span className="text-muted">brak</span>}</div>
                  {item?.key && <div className="mt-1 text-sm text-muted">Klucz: {item.key}</div>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  // ---- Start ----
  if (phase === "intro") {
    return (
      <div className="card rise p-6 sm:p-8">
        {intro && <p className="text-ink-2">{intro}</p>}
        <ul className="mt-4 flex flex-wrap gap-2 text-sm text-muted">
          <li className="rounded-full bg-paper-3 px-3 py-1">{questions.length} pytań</li>
          <li className="rounded-full bg-paper-3 px-3 py-1">bez limitu czasu</li>
          {questions.some((x) => x.hint) && <li className="rounded-full bg-paper-3 px-3 py-1">💡 podpowiedzi przy pytaniach</li>}
          <li className="rounded-full bg-paper-3 px-3 py-1">odpowiedzi zapisują się w tej przeglądarce</li>
        </ul>
        {!isOpen ? (
          <p className="mt-6 rounded-xl bg-amber-soft p-4 text-sm text-ink">Prowadzący zamknął ten test. Nie można już wysyłać odpowiedzi.</p>
        ) : (
          <form
            className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim().length < 2) {
                setError("Wpisz imię, żeby prowadzący wiedział, czyje to odpowiedzi.");
                return;
              }
              setError(null);
              setPhase("q");
            }}
          >
            <label className="flex flex-1 flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink-2">Imię i nazwisko (albo imię i inicjał)</span>
              <input className="input text-lg" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" autoFocus placeholder="np. Ola Nowak" />
            </label>
            <button type="submit" className="btn btn-primary">
              {answered ? "Wracam do testu →" : "Zaczynamy →"}
            </button>
          </form>
        )}
        <p className="mt-3 text-xs text-muted">Po 6 miesiącach usuwamy imię i odpowiedzi opisowe. Wynik zostaje bez nazwiska.</p>
        {error && <p className="mt-3 text-sm text-accent">{error}</p>}
      </div>
    );
  }

  // ---- Przegląd ----
  if (phase === "review") {
    const missing = questions.filter((x) => isEmptyAnswer(answers[x.id])).length;
    return (
      <div className="rise">
        <div className="card p-6">
          <h2 className="font-display text-2xl">Sprawdź przed wysłaniem</h2>
          <p className="mt-1 text-sm text-muted">
            {name.trim()} · odpowiedzi: {answered} z {questions.length}
            {missing ? ` · bez odpowiedzi: ${missing}` : ""}
          </p>
        </div>
        <ol className="mt-4 space-y-2">
          {questions.map((x, i) => {
            const empty = isEmptyAnswer(answers[x.id]);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => {
                    setIdx(i);
                    setPhase("q");
                  }}
                  className={`card flex w-full items-start gap-3 p-3 text-left transition hover:ring-1 hover:ring-line-strong ${empty ? "ring-1 ring-accent/40" : ""}`}
                >
                  <span className="w-6 shrink-0 text-sm font-semibold text-muted">{i + 1}.</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-ink">{x.text}</span>
                    <span className={`mt-0.5 block truncate text-sm ${empty ? "text-accent" : "text-ink-2"}`}>{empty ? "brak odpowiedzi" : answerText(answers[x.id])}</span>
                  </span>
                  <span className="text-xs text-muted">zmień</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/95 py-4 backdrop-blur">
          <button type="button" className="btn btn-ghost" onClick={() => setPhase("q")}>
            ← Wróć do pytań
          </button>
          <button type="button" className="btn btn-primary" disabled={sending || !isOpen} onClick={() => void send()}>
            {sending ? "Wysyłam…" : missing ? `Wyślij (${missing} bez odpowiedzi)` : "Wyślij odpowiedzi"}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-accent">{error}</p>}
      </div>
    );
  }

  // ---- Pytanie ----
  const value = answers[q.id];
  const pv = preview(q, value);
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-3">
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${(answered / questions.length) * 100}%`, background: "var(--uni-brand, var(--accent))" } as CSSProperties} />
        </div>
        <span className="text-sm whitespace-nowrap text-muted">
          {answered}/{questions.length}
        </span>
      </div>

      <div key={q.id} className="card rise p-6 sm:p-8">
        <div className="eyebrow mb-2">
          Pytanie {idx + 1} z {questions.length}
        </div>
        <h2 className="font-display text-2xl leading-snug text-ink sm:text-3xl">{q.text}</h2>
        {q.note && <p className="mt-2 text-sm text-muted">{q.note}</p>}

        <div className="mt-5">
          {q.kind === "list" ? (
            <div className="grid gap-2">
              {listOf(value, q.count).map((v, i) => (
                <label key={i} className="flex items-center gap-3">
                  <span className="w-5 text-right text-sm font-semibold text-muted">{i + 1}.</span>
                  <input
                    ref={i === 0 ? (el) => void (firstInput.current = el) : undefined}
                    className="input flex-1"
                    value={v}
                    maxLength={300}
                    onChange={(e) => {
                      const next = listOf(value, q.count);
                      next[i] = e.target.value;
                      setValue(q.id, next);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && i < q.count - 1) {
                        e.preventDefault();
                        (e.currentTarget.closest(".grid")?.querySelectorAll("input")[i + 1] as HTMLInputElement | undefined)?.focus();
                      } else onEnter(e);
                    }}
                  />
                </label>
              ))}
            </div>
          ) : q.kind === "open" ? (
            <textarea
              ref={(el) => void (firstInput.current = el)}
              className="input min-h-28 w-full"
              value={typeof value === "string" ? value : ""}
              maxLength={1000}
              onChange={(e) => setValue(q.id, e.target.value)}
              placeholder="Twoja odpowiedź"
            />
          ) : (
            <input
              ref={(el) => void (firstInput.current = el)}
              className="input w-full text-lg"
              value={typeof value === "string" ? value : ""}
              maxLength={300}
              inputMode={q.kind === "number" ? "decimal" : "text"}
              onChange={(e) => setValue(q.id, e.target.value)}
              onKeyDown={onEnter}
              placeholder={q.kind === "number" ? "np. 1 234" : q.kind === "duration" ? "np. 1 min 20 s" : "Twoja odpowiedź"}
            />
          )}
          {pv && <p className={`mt-2 text-sm ${pv.startsWith("Rozpoznano") ? "text-moss" : "text-accent"}`}>{pv}</p>}
        </div>

        {q.hint && (
          <div className="mt-5">
            <button type="button" className="btn btn-secondary btn-sm" aria-expanded={openHint === q.id} onClick={() => toggleHint(q.id)}>
              💡 {openHint === q.id ? "Schowaj podpowiedź" : "Gdzie to znaleźć?"}
            </button>
            {openHint === q.id && (
              <div className="rise relative mt-3 rounded-2xl border border-sky/30 bg-sky-soft p-4 sm:p-5">
                <span className="absolute -top-2 left-6 size-4 rotate-45 border-t border-l border-sky/30 bg-sky-soft" aria-hidden />
                <div className="mb-3 flex flex-wrap items-center gap-1 text-sm">
                  {q.hint.path.map((p, i) => (
                    <span key={i} className="flex items-center gap-1">
                      {i > 0 && <span className="text-muted">→</span>}
                      <span className="rounded-md bg-paper px-2 py-0.5 font-semibold text-ink shadow-sm">{p}</span>
                    </span>
                  ))}
                </div>
                {q.hint.area !== "none" && <Ga4Mock hint={q.hint} />}
                {q.hint.tip && <p className="mt-3 text-sm text-ink">{q.hint.tip}</p>}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost" onClick={() => (idx === 0 ? setPhase("intro") : go(idx - 1))}>
          ← {idx === 0 ? "Start" : "Wstecz"}
        </button>
        <span className="hidden text-xs text-muted sm:block">Enter = dalej</span>
        <button type="button" className="btn btn-primary" onClick={() => go(idx + 1)}>
          {idx === questions.length - 1 ? "Przejrzyj i wyślij →" : isEmptyAnswer(value) ? "Pomiń →" : "Dalej →"}
        </button>
      </div>

      <nav className="mt-6 flex flex-wrap gap-1.5" aria-label="Pytania">
        {questions.map((x, i) => {
          const done = !isEmptyAnswer(answers[x.id]);
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => go(i)}
              aria-current={i === idx ? "step" : undefined}
              title={x.text}
              className={`size-8 rounded-lg text-xs font-semibold transition ${i === idx ? "ring-2 ring-ink" : ""} ${done ? "bg-ink text-paper" : "bg-paper-3 text-muted hover:bg-line"}`}
            >
              {i + 1}
            </button>
          );
        })}
        <button type="button" onClick={() => setPhase("review")} className="h-8 rounded-lg bg-paper-3 px-3 text-xs font-semibold text-ink-2 hover:bg-line">
          Przegląd
        </button>
      </nav>
    </div>
  );
}
