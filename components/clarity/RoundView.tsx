"use client";

/**
 * Jedna runda „Detektywa z mapą cieplną”: dowody w panelu (lewa kolumna) i trzy kroki (prawa kolumna):
 * diagnoza (element + sygnał) → hipoteza → zmiana do testu. Po ostatnim kroku: punkty, wynik testu A/B i omówienie.
 * Ocenia tylko serwer; wyborów nie da się zmienić po zatwierdzeniu.
 */
import { useState } from "react";
import { clChange, clDiagnose, clHypothesis, type ClOpened } from "@/app/gra/clarity-actions";
import type { EvidenceTab, Option, Round, RoundResult, TestResult } from "@/lib/clarity/model";
import { NETWORK_ERROR } from "@/lib/abtest/text";
import { Evidence } from "./Evidence";

type Res = { ok: true; opened: ClOpened } | { ok: false; error: string };
type Props = { code: string; opened: ClOpened; onChange: (o: ClOpened) => void; onError: (e: string) => void; onBack: () => void };

const labelOf = (opts: Option[], id: string | null) => opts.find((o) => o.id === id)?.label ?? "–";
const signed = (x: number, d = 1) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x * 100).toLocaleString("pl-PL", { maximumFractionDigits: d })}%`;
const pct = (x: number, d = 2) => `${(x * 100).toLocaleString("pl-PL", { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
const int = (x: number) => Math.round(x).toLocaleString("pl-PL");

function Choices({ name, options, value, onPick, disabled }: { name: string; options: Option[]; value: string; onPick: (id: string) => void; disabled?: boolean }) {
  return (
    <div className="cl-choices" role="radiogroup">
      {options.map((o) => (
        <label key={o.id} className={`cl-choice${value === o.id ? " is-on" : ""}`}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} disabled={disabled} onChange={() => onPick(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

export function RoundView({ code, opened, onChange, onError, onBack }: Props) {
  const { round, state } = opened;
  const [busy, setBusy] = useState(false);
  const [element, setElement] = useState<string>(state.element ?? "");
  const [signal, setSignal] = useState<string>(state.signal ?? "");
  const [hypothesis, setHypothesis] = useState<string>(state.hypothesis ?? "");
  const [change, setChange] = useState<string>(state.change ?? "");
  const [seen, setSeen] = useState<Set<EvidenceTab>>(() => new Set<EvidenceTab>(["clicks"]));
  const result = state.result;
  const step = state.step;

  const run = async (fn: () => Promise<Res>) => {
    setBusy(true);
    try {
      const r = await fn();
      if (r.ok) onChange(r.opened);
      else onError(r.error);
    } catch {
      onError(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const selectable = step === 0 ? new Set(round.suspects.map((s) => s.id)) : undefined;

  return (
    <main className="cl-round">
      <div className="cl-round__head">
        <button type="button" className="cl-link" onClick={onBack}>
          ← Wszystkie sprawy
        </button>
        <span className="cl-chip">Sprawa {round.n}</span>
        <h1>{round.title}</h1>
        {round.lesson && <p className="cl-lesson">{round.lesson}</p>}
        <p className="cl-story">{round.story}</p>
        {round.notes.length > 0 && (
          <div className="cl-notes">
            {round.notes.map((n) => (
              <div key={n.title} className="cl-note">
                <span aria-hidden>{n.icon}</span>
                <span>
                  <b>{n.title}</b> {n.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="cl-round__grid">
        <Evidence
          round={round}
          selectable={selectable}
          selected={step === 0 ? element || null : state.element}
          onSelect={step === 0 ? setElement : undefined}
          onSeen={(t) => setSeen((s) => (s.has(t) ? s : new Set([...s, t])))}
        />

        <aside className="cl-steps">
          <section className={`cl-card cl-step${step === 0 ? " is-active" : " is-done"}`}>
            <h2>
              <span className="cl-step__n">1</span> Diagnoza
            </h2>
            {step === 0 ? (
              <>
                <p className="cl-q">Który element sprawia problem?</p>
                <Choices name="element" options={round.suspects} value={element} onPick={setElement} disabled={busy} />
                <p className="cl-q">Który sygnał to pokazuje?</p>
                <Choices name="signal" options={round.signals} value={signal} onPick={setSignal} disabled={busy} />
                <button type="button" className="cl-btn cl-btn--primary" disabled={busy || !element || !signal} onClick={() => run(() => clDiagnose(code, round.id, element, signal, [...seen]))}>
                  Zatwierdź diagnozę →
                </button>
                <p className="cl-muted cl-small">Zanim zatwierdzisz, zajrzyj do wszystkich zakładek panelu. Wyboru nie da się zmienić.</p>
              </>
            ) : (
              <p className="cl-summary">
                <b>{labelOf(round.suspects, state.element)}</b> · {labelOf(round.signals, state.signal)}
              </p>
            )}
          </section>

          {step >= 1 && (
            <section className={`cl-card cl-step${step === 1 ? " is-active" : " is-done"}`}>
              <h2>
                <span className="cl-step__n">2</span> Hipoteza
              </h2>
              {step === 1 ? (
                <>
                  <p className="cl-q">Co najlepiej wyjaśnia to, co widać w danych?</p>
                  <Choices name="hypothesis" options={round.hypotheses} value={hypothesis} onPick={setHypothesis} disabled={busy} />
                  <button type="button" className="cl-btn cl-btn--primary" disabled={busy || !hypothesis} onClick={() => run(() => clHypothesis(code, round.id, hypothesis))}>
                    Zatwierdź hipotezę →
                  </button>
                </>
              ) : (
                <p className="cl-summary">{labelOf(round.hypotheses, state.hypothesis)}</p>
              )}
            </section>
          )}

          {step >= 2 && (
            <section className={`cl-card cl-step${step === 2 ? " is-active" : " is-done"}`}>
              <h2>
                <span className="cl-step__n">3</span> Zmiana do testu (wariant B)
              </h2>
              {step === 2 ? (
                <>
                  <p className="cl-q">Co sprawdzisz w teście A/B? Wariant A to obecna strona.</p>
                  <Choices name="change" options={round.changes} value={change} onPick={setChange} disabled={busy} />
                  <button type="button" className="cl-btn cl-btn--primary" disabled={busy || !change} onClick={() => run(() => clChange(code, round.id, change))}>
                    Zatwierdź i uruchom test ({round.test.days} dni) →
                  </button>
                </>
              ) : (
                <p className="cl-summary">{labelOf(round.changes, state.change)}</p>
              )}
            </section>
          )}
        </aside>
      </div>

      {result && <ResultView round={round} result={result} />}
    </main>
  );
}

function TestCard({ round, test }: { round: Round; test: TestResult }) {
  if (test.untestable)
    return (
      <section className="cl-card cl-test">
        <h2>Test A/B</h2>
        <p>Tego wyboru nie da się sprawdzić testem A/B: strona zostaje taka sama, więc nie ma wariantu B do porównania.</p>
      </section>
    );
  const pa = test.a.conv / Math.max(1, test.a.sessions);
  const pb = test.b.conv / Math.max(1, test.b.sessions);
  const top = Math.max(pa, pb, 1e-6) * 1.15;
  const verdict = test.verdict === "win" ? "✓ B wygrywa" : test.verdict === "lose" ? "✗ B przegrywa" : "≈ Brak rozstrzygnięcia";
  return (
    <section className="cl-card cl-test">
      <h2>
        Test A/B · {test.days} dni
      </h2>
      <p className="cl-muted">{test.metric}</p>
      {test.skipped && (
        <p className="cl-skip">
          Bez testu. Tak wyglądałby test zmiany „{labelOf(round.changes, test.tested)}”, gdyby zabrał miejsce na stronie:
        </p>
      )}
      <div className="cl-arms">
        {[
          { id: "A", name: "A · obecna strona", arm: test.a, p: pa },
          { id: "B", name: `B · ${labelOf(round.changes, test.tested)}`, arm: test.b, p: pb },
        ].map((x) => (
          <div key={x.id} className={`cl-arm cl-arm--${x.id}`}>
            <span className="cl-arm__name">{x.name}</span>
            <span className="cl-arm__bar" aria-hidden>
              <span style={{ width: `${(x.p / top) * 100}%` }} />
            </span>
            <span className="cl-arm__num">
              <b>{pct(x.p)}</b>
              <small>
                {int(x.arm.conv)} z {int(x.arm.sessions)}
              </small>
            </span>
          </div>
        ))}
      </div>
      <div className="cl-test__sum">
        <div>
          <small>Zmiana B wobec A</small>
          <strong>{signed(test.uplift)}</strong>
        </div>
        <div>
          <small>Szansa, że B jest lepsze</small>
          <strong>{test.chance > 0.995 ? "> 99%" : test.chance < 0.005 ? "< 1%" : `${Math.round(test.chance * 100)}%`}</strong>
        </div>
        <div>
          <small>Werdykt (próg 95%)</small>
          <strong className={`cl-verdict cl-verdict--${test.verdict}`}>{verdict}</strong>
        </div>
      </div>
      <p className="cl-small">
        Prawdziwy efekt tej zmiany w symulacji: <b>{signed(test.trueUplift, 0)}</b>. Wynik testu różni się od niego o losowy szum: przy małej liczbie konwersji test może nie rozstrzygnąć nawet dobrej zmiany.
      </p>
    </section>
  );
}

function ResultView({ round, result }: { round: Round; result: RoundResult }) {
  return (
    <div className="cl-result">
      <section className="cl-card">
        <div className="cl-result__score">
          <strong>{result.points}</strong>
          <span>/ {result.max} pkt</span>
        </div>
        <ul className="cl-lines">
          {result.lines.map((l) => (
            <li key={l.id} className={l.earned >= l.max ? "is-ok" : l.earned > 0 ? "is-half" : "is-bad"}>
              <span className="cl-lines__icon" aria-hidden>
                {l.earned >= l.max ? "✓" : l.earned > 0 ? "◐" : "✗"}
              </span>
              <span>
                {l.label}
                {l.note && <small>{l.note}</small>}
              </span>
              <b>
                {l.earned}/{l.max}
              </b>
            </li>
          ))}
        </ul>
      </section>
      <TestCard round={round} test={result.test} />
      <section className="cl-card cl-truth">
        <h2>Co działo się naprawdę</h2>
        <p className="cl-truth__line">{result.truth}</p>
        <p>{result.reveal}</p>
        {result.why.length > 0 && (
          <>
            <h3>Dlaczego Twoje wybory nie były najlepsze</h3>
            <ul>
              {result.why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </>
        )}
        <h3>Najlepsze odpowiedzi</h3>
        <dl className="cl-best">
          <dt>Element</dt>
          <dd>{result.best.element}</dd>
          <dt>Sygnał</dt>
          <dd>{result.best.signal}</dd>
          <dt>Hipoteza</dt>
          <dd>{result.best.hypothesis}</dd>
          <dt>Zmiana</dt>
          <dd>{result.best.change}</dd>
        </dl>
      </section>
    </div>
  );
}
