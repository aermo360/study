"use client";

import { useEffect, useRef, useState } from "react";
import type { Feedback } from "@/lib/game/feedback";
import type { AnswerPayload } from "@/lib/game/judge";
import type { PublicTask } from "@/lib/game/public";
import { GameFrame } from "./GameFrame";
import { useT } from "./lang-context";
import { usePack } from "./pack-context";
import { CodeBlock, CodeLine, Rich } from "./Rich";

type Of<T extends PublicTask["type"]> = Extract<PublicTask, { type: T }>;

export type ViewProps<T extends PublicTask["type"]> = {
  task: Of<T>;
  busy: boolean;
  /** Ostatnia informacja zwrotna (częściowa po błędzie albo końcowa). */
  feedback: Feedback | null;
  onSubmit: (p: AnswerPayload) => void;
};

const done = (f: Feedback | null) => !!f?.finished;
const wrongSet = (f: Feedback | null) => new Set((f && !f.finished ? f.wrong : undefined) ?? []);

function SubmitButton({ disabled, busy, label }: { disabled?: boolean; busy: boolean; label?: string }) {
  const t = useT();
  return (
    <button type="submit" className="gra-btn gra-btn--primary" disabled={disabled || busy}>
      {busy ? t("Sprawdzam…") : (label ?? t("Sprawdź"))}
    </button>
  );
}

// ---- Wybór jednej opcji -----------------------------------------------------------------

export function QuizView({ task, busy, feedback, onSubmit }: ViewProps<"quiz">) {
  const [chosen, setChosen] = useState<number | null>(null);
  const reveal = feedback?.reveal?.type === "choice" ? feedback.reveal : null;
  return (
    <div className="gra-options">
      {task.options.map((o, i) => {
        const state = reveal ? (o.id === reveal.answerId ? "ok" : o.id === chosen ? "bad" : "dim") : "";
        return (
          <button
            key={o.id}
            type="button"
            className={`gra-option ${state && `gra-option--${state}`}`}
            disabled={busy || done(feedback)}
            onClick={() => {
              setChosen(o.id);
              onSubmit({ kind: "choice", choice: o.id });
            }}
          >
            <span className="gra-option__key">{"ABCDEF"[i]}</span>
            <span>
              <Rich text={o.text} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ColorView({ task, busy, feedback, onSubmit }: ViewProps<"color">) {
  const t = useT();
  const [chosen, setChosen] = useState<number | null>(null);
  const reveal = feedback?.reveal?.type === "choice" ? feedback.reveal : null;
  const swatchFirst = task.mode === "swatch-to-code";
  return (
    <div className="gra-stack">
      {swatchFirst ? (
        <div className="gra-swatch gra-swatch--big" style={{ background: task.color }} aria-label={t("Próbka koloru")} />
      ) : (
        <p className="gra-bigcode">{task.color}</p>
      )}
      <div className={`gra-options ${swatchFirst ? "" : "gra-options--grid"}`}>
        {task.options.map((o, i) => {
          const state = reveal ? (o.id === reveal.answerId ? "ok" : o.id === chosen ? "bad" : "dim") : "";
          return (
            <button
              key={o.id}
              type="button"
              className={`gra-option ${state && `gra-option--${state}`}`}
              disabled={busy || done(feedback)}
              onClick={() => {
                setChosen(o.id);
                onSubmit({ kind: "choice", choice: o.id });
              }}
            >
              <span className="gra-option__key">{"ABCD"[i]}</span>
              {swatchFirst ? <code>{o.text}</code> : <span className="gra-swatch" style={{ background: o.text }} aria-label={t("Próbka {key}", { key: "ABCD"[i] })} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DuelView({ task, busy, feedback, onSubmit }: ViewProps<"duel">) {
  const { duelLang } = usePack();
  const t = useT();
  const [chosen, setChosen] = useState<"a" | "b" | null>(null);
  const answer = feedback?.reveal?.type === "duel" ? feedback.reveal.answer : null;
  return (
    <div className="gra-stack">
      <CodeBlock code={task.html} />
      <div className="gra-duel">
        {(["a", "b"] as const).map((k, i) => {
          const sel = k === "a" ? task.a : task.b;
          const state = answer ? (sel === answer ? "ok" : chosen === k ? "bad" : "dim") : "";
          return (
            <button
              key={k}
              type="button"
              className={`gra-duel__card ${state && `gra-option--${state}`}`}
              disabled={busy || done(feedback)}
              onClick={() => {
                setChosen(k);
                onSubmit({ kind: "duel", choice: k });
              }}
            >
              <span className="gra-duel__corner">{i === 0 ? t("🥊 Lewy") : t("Prawy 🥊")}</span>
              <CodeBlock code={sel} lang={duelLang} className="gra-code--plain" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- Wpisywanie -----------------------------------------------------------------------

export function RebusView({ task, busy, feedback, onSubmit }: ViewProps<"rebus">) {
  const t = useT();
  const [text, setText] = useState("");
  return (
    <form
      className="gra-stack gra-center"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ kind: "text", text });
      }}
    >
      <div className="gra-rebus" aria-hidden>
        {task.emoji}
      </div>
      <div className="gra-row">
        <input className="gra-input gra-input--mono" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("np. strong")} disabled={done(feedback)} autoFocus aria-label={t("Odpowiedź")} />
        <SubmitButton busy={busy} disabled={!text.trim() || done(feedback)} />
      </div>
    </form>
  );
}

export function NumericView({ task, busy, feedback, onSubmit }: ViewProps<"numeric">) {
  const t = useT();
  const [text, setText] = useState("");
  // „15%”, „1 000”, „420 kliknięć” → liczba: zostają cyfry, przecinek/kropka i minus.
  const value = Number(text.replace(/\s/g, "").replace(",", ".").replace(/[^0-9.-]/g, ""));
  return (
    <form
      className="gra-row"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ kind: "number", value });
      }}
    >
      <input className="gra-input gra-input--mono gra-input--short" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} disabled={done(feedback)} autoFocus aria-label={t("Wynik")} />
      <span className="gra-muted">{task.unit}</span>
      <SubmitButton busy={busy} disabled={!/\d/.test(text) || !Number.isFinite(value) || done(feedback)} />
    </form>
  );
}

export function ClozeView({ task, busy, feedback, onSubmit }: ViewProps<"cloze">) {
  const t = useT();
  const [values, setValues] = useState<string[]>(task.gaps.map(() => ""));
  const wrong = wrongSet(feedback);
  const reveal = feedback?.reveal?.type === "gaps" ? feedback.reveal : null;
  const parts = task.code.split(/\[\[(\d+)\]\]/);
  return (
    <form
      className="gra-stack"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ kind: "values", values });
      }}
    >
      <pre className="gra-code gra-cloze">
        {parts.map((p, i) => {
          if (i % 2 === 0) return <span key={i}>{p}</span>;
          const g = Number(p);
          const gap = task.gaps[g];
          const cls = `gra-gap ${wrong.has(g) ? "gra-gap--bad" : ""} ${reveal ? (reveal.gaps[g]?.ok ? "gra-gap--ok" : "gra-gap--bad") : ""}`;
          const set = (v: string) => setValues((old) => old.map((x, j) => (j === g ? v : x)));
          return gap.options ? (
            <select key={i} className={cls} value={values[g]} onChange={(e) => set(e.target.value)} disabled={done(feedback)} aria-label={t("Luka {n}", { n: g + 1 })}>
              <option value="">…</option>
              {gap.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <input key={i} className={cls} value={values[g]} size={Math.max(6, values[g].length + 1)} onChange={(e) => set(e.target.value)} disabled={done(feedback)} aria-label={t("Luka {n}", { n: g + 1 })} />
          );
        })}
      </pre>
      <div>
        <SubmitButton busy={busy} disabled={values.some((v) => !v.trim()) || done(feedback)} />
      </div>
    </form>
  );
}

// ---- Klikanie w kod ------------------------------------------------------------------

export function SpotView({ task, busy, feedback, onSubmit }: ViewProps<"spot">) {
  const t = useT();
  const [picks, setPicks] = useState<number[]>([]);
  const wrong = wrongSet(feedback);
  const bugs = feedback?.reveal?.type === "bugs" ? new Set(feedback.reveal.bugs.map((b) => b.line)) : null;
  return (
    <div className="gra-stack">
      <ol className="gra-lines">
        {task.lines.map((line, i) => {
          const picked = picks.includes(i);
          const state = bugs ? (bugs.has(i) ? "ok" : picked ? "bad" : "") : wrong.has(String(i)) ? "bad" : picked ? "pick" : "";
          return (
            <li key={i}>
              <button
                type="button"
                className={`gra-lines__line ${state && `gra-lines__line--${state}`}`}
                disabled={done(feedback)}
                aria-pressed={picked}
                onClick={() => setPicks((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
              >
                <span className="gra-lines__no">{i + 1}</span>
                <CodeLine code={line} />
              </button>
            </li>
          );
        })}
      </ol>
      {feedback && !feedback.finished && feedback.missing ? <p className="gra-hint">{feedback.missing === 1 ? t("Brakuje jeszcze {n} błędu.", { n: feedback.missing }) : t("Brakuje jeszcze {n} błędów.", { n: feedback.missing })}</p> : null}
      <div>
        <button type="button" className="gra-btn gra-btn--primary" disabled={busy || !picks.length || done(feedback)} onClick={() => onSubmit({ kind: "picks", picks: picks.map(String) })}>
          {busy ? t("Sprawdzam…") : t("Sprawdź ({n})", { n: picks.length })}
        </button>
      </div>
    </div>
  );
}

export function OrderView({ task, busy, feedback, onSubmit }: ViewProps<"order">) {
  const t = useT();
  const [items, setItems] = useState(task.lines);
  const wrong = wrongSet(feedback);
  const move = (i: number, d: -1 | 1) =>
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  return (
    <div className="gra-stack">
      <ol className="gra-lines">
        {items.map((it, i) => (
          <li key={it.id} className={`gra-order ${wrong.has(i) ? "gra-lines__line--bad" : ""} ${done(feedback) && feedback?.correct ? "gra-lines__line--ok" : ""}`}>
            <span className="gra-lines__no">{i + 1}</span>
            <CodeLine code={it.text} />
            <span className="gra-order__btns">
              <button type="button" className="gra-icon" onClick={() => move(i, -1)} disabled={i === 0 || done(feedback)} aria-label={t("W górę")}>
                ▲
              </button>
              <button type="button" className="gra-icon" onClick={() => move(i, 1)} disabled={i === items.length - 1 || done(feedback)} aria-label={t("W dół")}>
                ▼
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div>
        <button type="button" className="gra-btn gra-btn--primary" disabled={busy || done(feedback)} onClick={() => onSubmit({ kind: "order", order: items.map((x) => x.id) })}>
          {busy ? t("Sprawdzam…") : t("Sprawdź kolejność")}
        </button>
      </div>
    </div>
  );
}

export function MatchView({ task, busy, feedback, onSubmit }: ViewProps<"match">) {
  const t = useT();
  const [active, setActive] = useState(0);
  const [assigned, setAssigned] = useState<(number | null)[]>(task.left.map(() => null));
  const wrong = wrongSet(feedback);
  const pairs = feedback?.reveal?.type === "pairs" ? feedback.reveal.pairs : null;
  const textOf = (id: number | null) => task.right.find((r) => r.id === id)?.text ?? "";
  const assign = (rightId: number) => {
    setAssigned((old) => {
      const next = old.map((x) => (x === rightId ? null : x));
      next[active] = rightId;
      const empty = next.findIndex((x) => x === null);
      setActive(empty === -1 ? active : empty);
      return next;
    });
  };
  return (
    <div className="gra-stack">
      <div className="gra-match">
        <ul className="gra-match__left">
          {task.left.map((l, i) => (
            <li key={i}>
              <button
                type="button"
                className={`gra-match__slot ${active === i && !done(feedback) ? "is-active" : ""} ${wrong.has(i) ? "gra-lines__line--bad" : ""} ${pairs ? "gra-lines__line--ok" : ""}`}
                onClick={() => setActive(i)}
                disabled={done(feedback)}
              >
                <span className="gra-match__l">
                  <Rich text={l} />
                </span>
                <span className="gra-match__r">{pairs ? pairs[i].right : assigned[i] !== null ? textOf(assigned[i]) : t("wybierz →")}</span>
              </button>
            </li>
          ))}
        </ul>
        <ul className="gra-match__right">
          {task.right.map((r) => (
            <li key={r.id}>
              <button type="button" className={`gra-chip ${assigned.includes(r.id) ? "is-used" : ""}`} onClick={() => assign(r.id)} disabled={done(feedback)}>
                {r.text}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <button
          type="button"
          className="gra-btn gra-btn--primary"
          disabled={busy || assigned.some((a) => a === null) || done(feedback)}
          onClick={() => onSubmit({ kind: "order", order: assigned.map((a) => a ?? -1) })}
        >
          {busy ? t("Sprawdzam…") : t("Sprawdź pary")}
        </button>
      </div>
    </div>
  );
}

// ---- Fakt czy fejk ---------------------------------------------------------------------

export function SwipeView({ task, busy, feedback, onSubmit }: ViewProps<"swipe">) {
  const t = useT();
  const [answers, setAnswers] = useState<(boolean | null)[]>(task.statements.map(() => null));
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(task.seconds);
  const [fly, setFly] = useState<"l" | "r" | null>(null);
  // Wysyłka nie przeszła (pauza, brak sieci): zegar stoi, a gracz wysyła ręcznie, zamiast utknąć na „Gotowe!”.
  const [retry, setRetry] = useState(false);
  const sent = useRef(false);
  const moving = useRef(false);
  const wasBusy = useRef(false);
  const send = (a: (boolean | null)[]) => {
    if (sent.current) return;
    sent.current = true;
    onSubmit({ kind: "swipe", answers: a });
  };
  const answer = (v: boolean) => {
    // Dwa szybkie klawisze w trakcie animacji nie mogą przeskoczyć stwierdzenia.
    if (moving.current || i >= task.statements.length || done(feedback)) return;
    moving.current = true;
    const next = answers.map((x, j) => (j === i ? v : x));
    setAnswers(next);
    setFly(v ? "r" : "l");
    setTimeout(() => {
      moving.current = false;
      setFly(null);
      setI(i + 1);
      if (i + 1 >= task.statements.length) send(next);
    }, 180);
  };

  useEffect(() => {
    if (busy) wasBusy.current = true;
    else if (wasBusy.current) {
      wasBusy.current = false;
      if (sent.current && !feedback?.finished) {
        sent.current = false;
        const t = setTimeout(() => setRetry(true), 0);
        return () => clearTimeout(t);
      }
    }
  }, [busy, feedback]);

  useEffect(() => {
    if (done(feedback) || sent.current || retry) return;
    if (left <= 0) {
      send(answers);
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") answer(true);
      if (e.key === "ArrowLeft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (feedback?.reveal?.type === "swipe") {
    return (
      <ul className="gra-swipe-list">
        {feedback.reveal.items.map((it, j) => (
          <li key={j} className={it.ok ? "is-ok" : "is-bad"}>
            <span className="gra-swipe-list__mark">{it.ok ? "✅" : "❌"}</span>
            <span>
              <Rich text={it.text} /> <strong>{it.fact ? t("Fakt.") : t("Fejk.")}</strong> <span className="gra-muted"><Rich text={it.why} /></span>
            </span>
          </li>
        ))}
      </ul>
    );
  }

  const current = task.statements[i];
  return (
    <div className="gra-swipe">
      <div className="gra-swipe__meta">
        <span>
          {Math.min(i + 1, task.statements.length)} / {task.statements.length}
        </span>
        <span className={left <= 10 ? "gra-hot" : ""}>⏱ {left} s</span>
      </div>
      <div className={`gra-swipe__card ${fly ? `fly-${fly}` : ""}`}>{current ? <Rich text={current} /> : busy ? t("Liczę…") : t("Gotowe!")}</div>
      {retry && !busy && !done(feedback) && (
        <button
          type="button"
          className="gra-btn gra-btn--primary"
          onClick={() => {
            setRetry(false);
            send(answers);
          }}
        >
          {t("Wyślij odpowiedzi")}
        </button>
      )}
      <div className="gra-swipe__btns">
        <button type="button" className="gra-btn gra-btn--bad" onClick={() => answer(false)} disabled={!current || busy}>
          {t("👈 Fejk")}
        </button>
        <button type="button" className="gra-btn gra-btn--ok" onClick={() => answer(true)} disabled={!current || busy}>
          {t("Fakt 👉")}
        </button>
      </div>
      <p className="gra-muted gra-small">{t("Strzałki ← → też działają.")}</p>
    </div>
  );
}

// ---- Audyt na makiecie ---------------------------------------------------------------

// Wygląd zaznaczeń w makiecie. Same style (zapis do DOM ramki działa wszędzie, także w Safari).
const HS_STYLE = `.gra-hs-pick{outline:3px solid #7c3aed!important;outline-offset:3px;background-color:rgb(124 58 237 / .08)!important}
.gra-hs-bad{outline:3px solid #e11d48!important;outline-offset:3px}
.gra-hs-ok{outline:3px solid #16a34a!important;outline-offset:3px}`;

const HS_WIDTH = 720;
type HsBox = { id: string; x: number; y: number; w: number; h: number; label: string };

/**
 * Audyt makiety. Kliknięcia łapią przezroczyste przyciski rysowane NAD ramką (jak w snajperze), a nie nasłuch
 * w dokumencie ramki: Safari w ramce `sandbox` bez `allow-scripts` nie uruchamia żadnego JS, także obsługi
 * podpiętej z zewnątrz, więc kliknięcia w makietę nic tam nie robiły. Przyciski działają też z klawiatury.
 */
export function HotspotView({ task, busy, feedback, onSubmit }: ViewProps<"hotspot">) {
  const t = useT();
  const [picks, setPicks] = useState<string[]>([]);
  const [doc, setDoc] = useState<Document | null>(null);
  const [boxes, setBoxes] = useState<HsBox[]>([]);
  // Ramka rośnie do wysokości makiety: nad nakładką nie da się przewijać, więc nic nie może być ucięte.
  const [frameH, setFrameH] = useState(420);
  const wrap = useRef<HTMLDivElement>(null);
  const finished = done(feedback);
  const wrong = wrongSet(feedback);
  const spots = feedback?.reveal?.type === "spots" ? feedback.reveal.spots : null;

  // Style zaznaczeń w ramce i położenie elementów [data-hs] (przeliczane przy zmianie rozmiaru).
  useEffect(() => {
    if (!doc) return;
    if (!doc.getElementById("gra-hs-style")) {
      const style = doc.createElement("style");
      style.id = "gra-hs-style";
      style.textContent = HS_STYLE;
      doc.head.appendChild(style);
    }
    const measure = () => {
      setFrameH(Math.max(420, Math.ceil(doc.documentElement.scrollHeight)));
      const scale = Math.min(1, (wrap.current?.clientWidth ?? HS_WIDTH) / HS_WIDTH);
      setBoxes(
        Array.from(doc.querySelectorAll("[data-hs]")).map((el) => {
          const r = el.getBoundingClientRect();
          const label = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 80) || t("element makiety");
          return { id: el.getAttribute("data-hs")!, x: r.left * scale, y: r.top * scale, w: r.width * scale, h: r.height * scale, label };
        }),
      );
    };
    const first = setTimeout(measure, 0);
    // Obrazy w makiecie mogą dociągnąć się później i przesunąć elementy.
    const later = setTimeout(measure, 600);
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => {
      clearTimeout(first);
      clearTimeout(later);
      ro.disconnect();
    };
  }, [doc, t]);

  useEffect(() => {
    if (!doc) return;
    doc.querySelectorAll("[data-hs]").forEach((el) => {
      const id = el.getAttribute("data-hs")!;
      el.classList.remove("gra-hs-pick", "gra-hs-bad", "gra-hs-ok");
      const spot = spots?.find((s) => s.id === id);
      if (spot?.problem) el.classList.add("gra-hs-ok");
      else if (spots && picks.includes(id)) el.classList.add("gra-hs-bad");
      else if (wrong.has(id)) el.classList.add("gra-hs-bad");
      else if (picks.includes(id)) el.classList.add("gra-hs-pick");
    });
  });

  const toggle = (id: string) => setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="gra-stack">
      <div ref={wrap} className="gra-sniper">
        <GameFrame snippet={task.page} width={HS_WIDTH} height={frameH} title={t("Makieta do audytu")} onDoc={setDoc} />
        <div className="gra-hs-overlay">
          {boxes.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`gra-hs-btn ${picks.includes(b.id) ? "is-on" : ""}`}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
              aria-pressed={picks.includes(b.id)}
              aria-label={t("Fragment makiety: {label}", { label: b.label })}
              disabled={finished}
              onClick={() => toggle(b.id)}
            />
          ))}
        </div>
      </div>
      {feedback && !feedback.finished && feedback.missing ? <p className="gra-hint">{t("Znalezione nie wszystko: brakuje jeszcze {n}.", { n: feedback.missing })}</p> : null}
      {spots && (
        <ul className="gra-why">
          {spots.map((s) => (
            <li key={s.id} className={s.problem ? "is-ok" : picks.includes(s.id) ? "is-bad" : "gra-muted"}>
              {s.problem ? "🎯 " : picks.includes(s.id) ? "🙅 " : "· "}
              <Rich text={s.why} />
            </li>
          ))}
        </ul>
      )}
      <div>
        <button type="button" className="gra-btn gra-btn--primary" disabled={busy || !picks.length || finished} onClick={() => onSubmit({ kind: "picks", picks })}>
          {busy ? t("Sprawdzam…") : t("Sprawdź ({n})", { n: picks.length })}
        </button>
      </div>
    </div>
  );
}
