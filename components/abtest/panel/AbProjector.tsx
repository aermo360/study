import { abConfigOf, openRounds, playsOfSession, stateOf } from "@/lib/abtest/data";
import { roundInsights } from "@/lib/abtest/insights";
import { roundById, TRUTH, TRUTH_LINE } from "@/lib/abtest/rounds";
import { playersOf, standingsOf } from "@/lib/game/data";

/**
 * Rzutnik „Wyścigu wariantów”. Bez odsłony: kod, postęp rund i ranking drużyn.
 * Z odsłoną (prowadzący wybiera rundę w panelu): prawda rundy, decyzje klasy, dni zatrzymania i omówienie.
 * Odświeża się co 10 s.
 */
export async function AbProjector({ gameId, code, host, title }: { gameId: number; code: string; host: string; title: string }) {
  const [config, rows, players, standings] = await Promise.all([abConfigOf(gameId), playsOfSession(gameId), playersOf(gameId), standingsOf(gameId, "abtest")]);
  const active = players.filter((p) => !p.kicked);
  const open = new Set(openRounds(config));
  const rounds = config.rounds.flatMap((id) => roundById(id) ?? []);
  const plays = (id: string) => rows.filter((x) => x.roundId === id).map((x) => ({ playerId: x.playerId, state: stateOf(x) }));
  const revealed = config.revealed ? roundById(config.revealed) : undefined;

  if (revealed) {
    const ins = roundInsights(revealed, plays(revealed.id));
    const max = Math.max(1, ...ins.stopDays.map((d) => d.right + d.wrong));
    return (
      <div className="ab-root">
        <meta httpEquiv="refresh" content="10" />
        <main className="ab-proj">
          <span className="ab-chip">Runda {revealed.n} · odsłona</span>
          <h1>{revealed.title}</h1>
          <p className="ab-truth" style={{ fontSize: 30 }}>
            {TRUTH_LINE[revealed.id]}
          </p>
          <div className="ab-proj__grid">
            <section className="ab-card">
              <h2>Jak zdecydowała klasa ({ins.finished})</h2>
              {ins.decisions.map((d) => (
                <div key={d.id} className={`ab-hbar${d.right ? " is-right" : ""}`}>
                  <span className="ab-hbar__label">
                    {d.right ? "✓ " : ""}
                    {d.label}
                  </span>
                  <span className="ab-hbar__track">
                    <span className="ab-hbar__fill" style={{ width: `${ins.finished ? (d.count / ins.finished) * 100 : 0}%` }} />
                  </span>
                  <b className="num">{d.count}</b>
                </div>
              ))}
              <p className="ab-muted" style={{ marginTop: 16 }}>
                Typ na oko trafiło {ins.correctPredictionPct ?? 0}% · decyzję trafiło {ins.correctDecisionPct ?? 0}%
                {revealed.kind === "race" ? ` · fałszywi zwycięzcy: ${ins.falseWinners}` : ""}
              </p>
            </section>
            <section className="ab-card">
              {revealed.kind === "race" ? (
                <>
                  <h2>Kiedy zatrzymaliście test</h2>
                  <div className="ab-hist" role="img" aria-label="Histogram dni zatrzymania testu">
                    {ins.stopDays.map((d) => (
                      <div key={d.day} className="ab-hist__col">
                        {d.right > 0 && <span className="ab-hist__ok" style={{ height: `${(d.right / max) * 140}px` }} />}
                        {d.wrong > 0 && <span className="ab-hist__bad" style={{ height: `${(d.wrong / max) * 140}px` }} />}
                      </div>
                    ))}
                  </div>
                  <div className="ab-hist__x">
                    {ins.stopDays.map((d) => (
                      <span key={d.day}>{d.day}</span>
                    ))}
                  </div>
                  <p className="ab-muted ab-small">
                    ✓ zielone: trafna decyzja · ✗ czerwone: nietrafna · rozsądny koniec testu: do {"goodDays" in TRUTH[revealed.id] ? (TRUTH[revealed.id] as { goodDays: number }).goodDays : "–"}. dnia
                  </p>
                </>
              ) : (
                <>
                  <h2>Intuicja kontra dane</h2>
                  <p>✓ typ i ✓ decyzja: {ins.intuition.bothRight}</p>
                  <p>✗ typ, ale dane poprawiły decyzję: {ins.intuition.dataFixed}</p>
                  <p>✓ typ, ✗ decyzja: {ins.intuition.dataMisled}</p>
                  <p>✗ typ i ✗ decyzja: {ins.intuition.bothWrong}</p>
                </>
              )}
            </section>
          </div>
          <section className="ab-card" style={{ marginTop: 24 }}>
            <h2>Dlaczego</h2>
            <p style={{ fontSize: 22, margin: 0 }}>{TRUTH[revealed.id].reveal}</p>
          </section>
        </main>
      </div>
    );
  }

  const ranking = standings.teams.slice(0, 8);
  return (
    <div className="ab-root">
      <meta httpEquiv="refresh" content="10" />
      <main className="ab-proj">
        <h1>{title}</h1>
        <p style={{ fontSize: 28, margin: 0 }}>
          Wejdź na <strong>{host}/gra</strong> i wpisz kod <strong style={{ fontSize: 44, letterSpacing: 4 }}>{code}</strong>
        </p>
        <div className="ab-proj__grid">
          <section className="ab-card">
            <h2>Rundy</h2>
            {rounds.map((r) => {
              const done = plays(r.id).filter((p) => p.state.result).length;
              const isOpen = open.has(r.id);
              return (
                <div key={r.id} className="ab-hbar">
                  <span className="ab-hbar__label">
                    {r.n}. {isOpen ? r.title : "🔒"}
                  </span>
                  <span className="ab-hbar__track">
                    <span className="ab-hbar__fill" style={{ width: `${isOpen && active.length ? (done / active.length) * 100 : 0}%`, background: "var(--ab-accent)" }} />
                  </span>
                  <b className="num">{isOpen ? `${done}/${active.length}` : ""}</b>
                </div>
              );
            })}
          </section>
          <section className="ab-card">
            <h2>Ranking drużyn</h2>
            {ranking.length === 0 ? (
              <p className="ab-muted">Pojawi się po pierwszych decyzjach.</p>
            ) : (
              <ol style={{ margin: 0, paddingLeft: 28, display: "flex", flexDirection: "column", gap: 10 }}>
                {ranking.map((t) => (
                  <li key={t.id} style={{ fontSize: 24 }}>
                    {t.emoji} {t.name} · <b className="num">{t.score} pkt</b> <span className="ab-muted ab-small">średnio na osobę</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
