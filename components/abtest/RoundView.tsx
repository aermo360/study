"use client";

/**
 * Jedna runda „Wyścigu wariantów”: typ na oko → dane (wyścig dzień po dniu albo gotowy wykres) → decyzja z odpowiedziami → wynik i odsłona prawdy.
 * Wszystkie liczby liczone w przeglądarce z liczników przysłanych przez serwer; ocenia tylko serwer.
 */
import { useMemo, useState } from "react";
import { abAdvance, abDecide, abPredict, type AbOpened } from "@/app/gra/abtest-actions";
import { METRIC_LABEL, type ChartData, type ChartRound, type MetricId, type RaceData, type RaceRound, type RoundResult } from "@/lib/abtest/model";
import { chanceBetter, cumulative, fmt, interval, metric, srmPValue } from "@/lib/abtest/stats";
import { NETWORK_ERROR, parseNum } from "@/lib/abtest/text";
import { BarChart, ChanceGauge, LineChart, type Series } from "./charts";
import { Mockup } from "./Mockup";

const UNIT: Record<MetricId, { digits: number; suffix: string }> = {
  ctr: { digits: 2, suffix: "%" },
  cvr: { digits: 1, suffix: "%" },
  perMille: { digits: 2, suffix: "" },
  cpa: { digits: 0, suffix: " zł" },
  aov: { digits: 0, suffix: " zł" },
  revMille: { digits: 0, suffix: " zł" },
};
const mf = (m: MetricId) => (y: number) => `${fmt(y, UNIT[m].digits)}${UNIT[m].suffix}`;
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
const int = (x: number) => Math.round(x).toLocaleString("pl-PL");

type Props = { code: string; opened: AbOpened; onChange: (o: AbOpened) => void; onError: (e: string) => void; onBack: () => void; /** Gra skończona: dopiero wtedy link do slajdów (są na nich rozwiązania następnych rund). */ ended: boolean };

export function RoundView({ code, opened, onChange, onError, onBack, ended }: Props) {
  const { round, state, data } = opened;
  const [busy, setBusy] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [decision, setDecision] = useState<string>("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [emptyOk, setEmptyOk] = useState(false);
  const result = state.result;

  const run = async (fn: () => Promise<{ ok: true; opened: AbOpened } | { ok: false; error: string }>) => {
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

  const submit = async () => {
    if (!decision) return onError("Wybierz decyzję.");
    const parsed = Object.fromEntries(round.questions.map((q) => [q.id, parseNum(answers[q.id] ?? "")]));
    // Decyzji nie da się cofnąć, więc nieczytelna liczba zatrzymuje wysłanie, a puste pole wymaga potwierdzenia.
    const unread = round.questions.find((q) => parsed[q.id] === null && (answers[q.id] ?? "").trim());
    if (unread) return setNote(`Nie rozumiem liczby w polu „${unread.label}”. Wpisz jedną liczbę, np. 12,5.`);
    if (!emptyOk && round.questions.some((q) => parsed[q.id] === null)) {
      setEmptyOk(true);
      return setNote("Puste pole to 0 punktów za to pytanie. Uzupełnij je albo zatwierdź jeszcze raz.");
    }
    setNote("");
    await run(() => abDecide(code, round.id, decision, parsed, state.day));
  };

  // Klik w wykres wpisuje odpowiedź do pierwszego pytania z sekundą albo tygodniem.
  const pickQ = round.questions.find((q) => q.unit === "s" || q.unit === "tydz.");
  const onPick = !result && pickQ ? (x: number) => setAnswers((a) => ({ ...a, [pickQ.id]: String(x) })) : undefined;

  return (
    <main className="ab-round">
      <div className="ab-round__head">
        <button type="button" className="ab-link" onClick={onBack}>
          ← Wszystkie rundy
        </button>
        <span className="ab-chip">Runda {round.n}</span>
        <h1>{round.title}</h1>
        {round.lesson && <p className="ab-lesson">{round.lesson}</p>}
      </div>

      <section className="ab-story">
        <p>{round.story}</p>
        <div className="ab-mocks">
          {round.variants.map((v, i) => (
            <Mockup key={v.id} v={v} slot={i + 1} compact={state.prediction !== null} />
          ))}
        </div>
      </section>

      {state.prediction === null ? (
        <section className="ab-card ab-predict">
          <h2>{round.kind === "race" ? "Typ na oko: który wariant wygra?" : "Typ na oko, zanim zobaczysz dane"}</h2>
          <p className="ab-muted">Tylko intuicja: dane pokażą się po typie. Trafny typ to 10 punktów, ale ważniejsza jest decyzja oparta na danych.</p>
          <div className="ab-options">
            {round.predictions.map((p) => (
              <button key={p.id} type="button" className="ab-btn" disabled={busy} onClick={() => run(() => abPredict(code, round.id, p.id))}>
                {p.label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <p className="ab-muted ab-yourpick">
            Twój typ: <b>{round.predictions.find((p) => p.id === state.prediction)?.label}</b>
          </p>
          {round.kind === "race" && data?.kind === "race" && (
            <Race
              round={round}
              data={data}
              day={state.day}
              done={Boolean(result) || deciding}
              busy={busy}
              onAdvance={(n) => run(() => abAdvance(code, round.id, n))}
              onStop={() => setDeciding(true)}
            />
          )}
          {round.kind === "chart" && data?.kind === "chart" && <Charts round={round} data={data} onPick={onPick} picked={pickQ ? parseNum(answers[pickQ.id] ?? "") : null} />}

          {!result && (round.kind === "chart" || deciding) && (
            <section className="ab-card ab-decide">
              <h2>{round.kind === "race" ? `Test zatrzymany po ${state.day} ${state.day === 1 ? "dniu" : "dniach"}. Decyzja?` : "Decyzja"}</h2>
              <div className="ab-choices" role="radiogroup">
                {round.decisions.map((d) => (
                  <label key={d.id} className={`ab-choice${decision === d.id ? " is-on" : ""}`}>
                    <input type="radio" name="decision" value={d.id} checked={decision === d.id} onChange={() => setDecision(d.id)} />
                    {d.label}
                  </label>
                ))}
              </div>
              {round.questions.map((q) => (
                <label key={q.id} className="ab-q">
                  <span>
                    {q.label}
                    {q.hint && <small> {q.hint}</small>}
                  </span>
                  <span className="ab-q__input">
                    <input inputMode="decimal" value={answers[q.id] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} placeholder="np. 12,5" />
                    {q.unit && <em>{q.unit}</em>}
                  </span>
                </label>
              ))}
              {note && (
                <p className="ab-msg ab-msg--error" role="alert">
                  {note}
                </p>
              )}
              <div className="ab-options">
                {round.kind === "race" && (
                  <button type="button" className="ab-btn ab-btn--ghost" disabled={busy} onClick={() => setDeciding(false)}>
                    Jednak testuję dalej
                  </button>
                )}
                <button type="button" className="ab-btn ab-btn--primary" disabled={busy || !decision} onClick={submit}>
                  Zatwierdź decyzję
                </button>
              </div>
              <p className="ab-muted">Decyzji nie da się zmienić. {round.kind === "race" ? "Zatwierdzenie kończy test na tym dniu." : ""}</p>
            </section>
          )}

          {result && <ResultView result={result} round={round} ended={ended} />}
        </>
      )}
    </main>
  );
}

/* ------------------------------------------------------------------ wyścig */

function Race({ round, data, day, done, busy, onAdvance, onStop }: { round: RaceRound; data: RaceData; day: number; done: boolean; busy: boolean; onAdvance: (n: number) => void; onStop: () => void }) {
  const [m, setM] = useState<MetricId>(round.primary);
  const [seg, setSeg] = useState<string | null>(null);
  const visits = round.top === "visits";
  const segLabel = seg ? round.segments.find((s) => s.id === seg)?.label : undefined;
  const [A, B] = round.variants;

  const series: Series[] = useMemo(
    () =>
      round.variants.map((v, i) => ({
        id: v.id,
        label: v.id === "A2" ? "A′" : v.id,
        slot: i + 1,
        points: Array.from({ length: day }, (_, k) => {
          const c = cumulative(data, v.id, k + 1, seg);
          const iv = interval(c, m, round.cpm, visits);
          return { x: k + 1, y: metric(c, m, round.cpm, visits), lo: iv?.[0] ?? null, hi: iv?.[1] ?? null };
        }),
      })),
    [round, data, day, seg, m, visits],
  );

  const chance: Series[] = useMemo(
    () =>
      B
        ? [
            {
              id: "p",
              label: `${B.id === "A2" ? "A′" : B.id} lepsze`,
              slot: 2,
              points: Array.from({ length: day }, (_, k) => {
                const p = chanceBetter(cumulative(data, A.id, k + 1, seg), cumulative(data, B.id, k + 1, seg), round.primary, visits);
                return { x: k + 1, y: p === null ? null : p * 100 };
              }),
            },
          ]
        : [],
    [A, B, data, day, seg, round.primary, visits],
  );

  const totals = round.variants.map((v) => ({ v, c: cumulative(data, v.id, day, seg), all: cumulative(data, v.id, day, null) }));
  const spent = totals.reduce((s, t) => s + (t.all.top * round.cpm) / 1000, 0);
  const budget = (round.maxDays * round.daily * 2 * round.cpm) / 1000;
  const pNow = B ? chanceBetter(cumulative(data, A.id, day, seg), cumulative(data, B.id, day, seg), round.primary, visits) : null;
  const tops = totals.map((t) => t.all.top);
  const topSum = tops.reduce((s, x) => s + x, 0);
  const srm = tops.length === 2 ? srmPValue(tops[0], tops[1]) : 1;
  const name = (id: string) => (id === "A2" ? "A′" : id);
  const isFraction = m === "ctr" || m === "cvr" || m === "perMille" || m === "cpa";

  return (
    <section className="ab-card ab-race">
      <div className="ab-race__bar">
        <div>
          <span className="ab-day">
            Dzień <b>{day}</b> z {round.maxDays}
          </span>
          <span className="ab-muted">
            {" "}
            · wydano {zl(spent)} z {zl(budget)}
          </span>
        </div>
        {!done && (
          <div className="ab-options">
            <button type="button" className="ab-btn" disabled={busy || day >= round.maxDays} onClick={() => onAdvance(1)}>
              +1 dzień
            </button>
            <button type="button" className="ab-btn" disabled={busy || day >= round.maxDays} onClick={() => onAdvance(7)}>
              +7 dni
            </button>
            <button type="button" className="ab-btn ab-btn--primary" disabled={busy} onClick={onStop}>
              ⏹ Zatrzymaj test i zdecyduj
            </button>
          </div>
        )}
      </div>
      <div className="ab-progress" aria-hidden>
        <span style={{ width: `${(day / round.maxDays) * 100}%` }} />
      </div>

      <div className="ab-tabs" role="tablist" aria-label="Metryka">
        {round.metrics.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={m === id} className={m === id ? "is-on" : ""} onClick={() => setM(id)}>
            {METRIC_LABEL[id]}
            {id === round.primary ? " ★" : ""}
          </button>
        ))}
      </div>
      {round.segments.length > 1 && (
        <div className="ab-tabs ab-tabs--seg" role="tablist" aria-label="Segment">
          <span className="ab-muted">Segment:</span>
          <button type="button" role="tab" aria-selected={seg === null} className={seg === null ? "is-on" : ""} onClick={() => setSeg(null)}>
            Razem
          </button>
          {round.segments.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={seg === s.id} className={seg === s.id ? "is-on" : ""} onClick={() => setSeg(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      <div className="ab-race__grid">
        <LineChart
          title={`${METRIC_LABEL[m]}${segLabel ? ` · ${segLabel}` : ""}, narastająco od startu testu`}
          series={series}
          xMin={1}
          xMax={round.maxDays}
          xLabel="dzień"
          yFmt={mf(m)}
          bands={isFraction}
        />
        <div className="ab-side">
          {B && <ChanceGauge value={pNow} better={name(B.id)} worse={name(A.id)} segment={segLabel} />}
          <p className="ab-muted ab-small">Liczone dla metryki ★ {METRIC_LABEL[round.primary].toLowerCase()}.</p>
          <div className="ab-split">
            <div className="ab-split__head">
              <span>Podział ruchu (plan 50/50)</span>
              <b>{topSum ? `${fmt((tops[0] / topSum) * 100, 1)}% / ${fmt((tops[1] / topSum) * 100, 1)}%` : "–"}</b>
            </div>
            <div className="ab-split__track" aria-hidden>
              <span className="ab-split__a" style={{ width: `${topSum ? (tops[0] / topSum) * 100 : 50}%` }} />
              <span className="ab-split__mid" />
            </div>
            <p className="ab-muted ab-small">
              Test zgodności z 50/50 (chi²): p = {srm < 0.0001 ? "< 0,0001" : fmt(srm, 4)}
            </p>
          </div>
        </div>
      </div>

      {B && (
        <LineChart
          title={`Szansa, że ${name(B.id)} jest lepsze, dzień po dniu${segLabel ? ` · ${segLabel}` : ""}`}
          series={chance}
          xMin={1}
          xMax={round.maxDays}
          yMin={0}
          yMax={100}
          height={190}
          xLabel="dzień"
          yFmt={(y) => `${Math.round(y)}%`}
          refs={[
            { y: 95, label: "95%" },
            { y: 5, label: "5%" },
          ]}
          bands={false}
        />
      )}

      <div className="ab-table-wrap">
        <table className="ab-table">
          <caption>
            Narastająco do dnia {day}
            {segLabel ? ` · ${segLabel}` : ""}
          </caption>
          <thead>
            <tr>
              <th>Wariant</th>
              <th>{visits ? "Wejścia" : "Wyświetlenia"}</th>
              {!visits && <th>Kliknięcia</th>}
              <th>Zakupy</th>
              <th>Przychód</th>
              <th>Koszt</th>
              {round.metrics.map((id) => (
                <th key={id}>{METRIC_LABEL[id]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {totals.map(({ v, c }, i) => (
              <tr key={v.id}>
                <td>
                  <i className={`ab-key ab-key--${i + 1}`} aria-hidden /> {v.name}
                </td>
                <td className="num">{int(c.top)}</td>
                {!visits && <td className="num">{int(c.clicks)}</td>}
                <td className="num">{int(c.buys)}</td>
                <td className="num">{zl(c.revenue)}</td>
                <td className="num">{zl((c.top * round.cpm) / 1000)}</td>
                {round.metrics.map((id) => (
                  <td key={id} className="num">
                    {(() => {
                      const val = metric(c, id, round.cpm, visits);
                      return val === null ? "–" : mf(id)(val);
                    })()}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ wykresy gotowe */

function Charts({ round, data, onPick, picked }: { round: ChartRound; data: ChartData; onPick?: (x: number) => void; picked: number | null }) {
  if (data.chart === "retention") {
    const series: Series[] = data.series.map((s, i) => ({ id: s.variant, label: s.variant, slot: i + 1, points: s.curve.map((y, x) => ({ x, y })) }));
    return (
      <section className="ab-card">
        <LineChart
          title="Ilu widzów ogląda jeszcze rolkę w danej sekundzie (100% = start)"
          series={series}
          xMin={0}
          xMax={15}
          yMin={0}
          yMax={100}
          xLabel="sekunda"
          xFmt={(x) => `${x} s`}
          yFmt={(y) => `${Math.round(y)}%`}
          bands={false}
          onPick={onPick}
          picked={picked}
        />
        {onPick && <p className="ab-muted ab-small">Kliknij wykres, żeby wpisać sekundę do odpowiedzi.</p>}
        <div className="ab-table-wrap">
          <table className="ab-table">
            <thead>
              <tr>
                <th>Wariant</th>
                <th>Wyświetlenia</th>
                <th>Po 3 s</th>
                <th>Do końca (15 s)</th>
                <th>CTR</th>
              </tr>
            </thead>
            <tbody>
              {data.series.map((s, i) => (
                <tr key={s.variant}>
                  <td>
                    <i className={`ab-key ab-key--${i + 1}`} aria-hidden /> {round.variants.find((v) => v.id === s.variant)?.name}
                  </td>
                  <td className="num">{int(s.views)}</td>
                  <td className="num">{s.curve[3]}%</td>
                  <td className="num">{s.curve[15]}%</td>
                  <td className="num">{fmt(s.ctr, 2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }
  const weeks = data.weeks;
  const bars = (key: "frequency" | "ctr" | "cpa") => weeks.map((w) => ({ x: w.week, label: `tydz. ${w.week}`, value: w[key] }));
  return (
    <section className="ab-card">
      <p className="ab-muted">Trzy wykresy, ta sama oś czasu: częstotliwość (ile razy przeciętna osoba widziała reklamę), CTR i koszt zakupu. Cel: CPA najwyżej {data.target} zł.</p>
      <BarChart title="Częstotliwość (łącznie od startu)" bars={bars("frequency")} yFmt={(y) => `${fmt(y, 1)}×`} onPick={onPick} picked={picked} height={170} />
      <LineChart
        title="CTR tygodniowo"
        series={[{ id: "ctr", label: "CTR", slot: 1, points: weeks.map((w) => ({ x: w.week, y: w.ctr })) }]}
        xMin={1}
        xMax={weeks.length}
        xLabel="tydzień"
        xFmt={(x) => `tydz. ${x}`}
        yFmt={(y) => `${fmt(y, 2)}%`}
        bands={false}
        height={190}
        onPick={onPick}
        picked={picked}
      />
      <LineChart
        title="Koszt zakupu (CPA) tygodniowo"
        series={[{ id: "cpa", label: "CPA", slot: 2, points: weeks.map((w) => ({ x: w.week, y: w.cpa })) }]}
        xMin={1}
        xMax={weeks.length}
        xLabel="tydzień"
        xFmt={(x) => `tydz. ${x}`}
        yFmt={(y) => `${Math.round(y)} zł`}
        refs={[{ y: data.target, label: `cel ${data.target} zł` }]}
        bands={false}
        height={190}
        onPick={onPick}
        picked={picked}
      />
      <div className="ab-table-wrap">
        <table className="ab-table">
          <thead>
            <tr>
              <th>Tydzień</th>
              <th>Częstotliwość</th>
              <th>CTR</th>
              <th>CPA</th>
              <th>Wydatki</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week}>
                <td>{w.week}</td>
                <td className="num">{fmt(w.frequency, 1)}×</td>
                <td className="num">{fmt(w.ctr, 2)}%</td>
                <td className="num">{w.cpa} zł</td>
                <td className="num">{zl(w.spend)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {onPick && <p className="ab-muted ab-small">Kliknij tydzień na wykresie, żeby wpisać go do odpowiedzi.</p>}
    </section>
  );
}

/* ------------------------------------------------------------------ wynik */

function ResultView({ result, round, ended }: { result: RoundResult; round: RaceRound | ChartRound; ended: boolean }) {
  return (
    <section className="ab-card ab-result">
      <div className="ab-result__score">
        <strong>{result.points}</strong>
        <span>/ {result.max} pkt</span>
      </div>
      <ul className="ab-lines">
        {result.lines.map((l) => (
          <li key={l.id} className={l.earned >= l.max ? "is-ok" : l.earned > 0 ? "is-half" : "is-bad"}>
            <span className="ab-lines__icon" aria-hidden>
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
      <h2>Co było naprawdę</h2>
      <p className="ab-truth">{result.truth}</p>
      <p>{result.reveal}</p>
      {ended && round.slide && (
        <a className="ab-link" href={`/s/${round.slide.deck}#${round.slide.slide}`} target="_blank" rel="noreferrer">
          Slajd z omówieniem ↗
        </a>
      )}
    </section>
  );
}
