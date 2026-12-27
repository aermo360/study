import { clarityConfigOf, openRounds, playsOfSession, stateOf } from "@/lib/clarity/data";
import { roundInsights, STEP_LABEL, type StepId } from "@/lib/clarity/insights";
import { roundById } from "@/lib/clarity/rounds";
import { withoutKicked } from "@/lib/abtest/text";
import { TRUTH } from "@/lib/clarity/truth";
import { playersOf, standingsOf } from "@/lib/game/data";

const STEPS: StepId[] = ["element", "signal", "hypothesis", "change"];

/**
 * Rzutnik „Detektywa z mapą cieplną”. Bez odsłony: kod, postęp spraw i ranking drużyn.
 * Z odsłoną (prowadzący wybiera sprawę w panelu): wybory klasy w każdym kroku, prawda i omówienie.
 * Odświeża się co 10 s.
 */
export async function ClarityProjector({ gameId, code, host, title }: { gameId: number; code: string; host: string; title: string }) {
  const [config, allRows, players, standings] = await Promise.all([clarityConfigOf(gameId), playsOfSession(gameId), playersOf(gameId), standingsOf(gameId, "clarity")]);
  const active = players.filter((p) => !p.kicked);
  const rows = withoutKicked(allRows, players);
  const open = new Set(openRounds(config));
  const rounds = config.rounds.flatMap((id) => roundById(id) ?? []);
  const plays = (id: string) => rows.filter((x) => x.roundId === id).map((x) => ({ playerId: x.playerId, state: stateOf(x) }));
  const revealed = config.revealed ? roundById(config.revealed) : undefined;

  if (revealed) {
    const ins = roundInsights(revealed, plays(revealed.id));
    const truth = TRUTH[revealed.id];
    return (
      <div className="cl-root">
        <main className="cl-proj">
          <span className="cl-chip">Sprawa {revealed.n} · omówienie</span>
          <h1>{revealed.title}</h1>
          <p className="cl-truth__line" style={{ fontSize: 28 }}>
            {truth.truth}
          </p>
          <div className="cl-proj__grid">
            {STEPS.map((s) => {
              const bars = ins.bars[s];
              const total = bars.reduce((a, b) => a + b.count, 0);
              return (
                <section key={s} className="cl-card">
                  <h2>
                    {STEP_LABEL[s]} ({total})
                  </h2>
                  {bars.map((b) => (
                    <div key={b.id} className={`cl-hbar is-${b.verdict}`}>
                      <span className="cl-hbar__label">
                        {b.verdict === "best" ? "✓ " : b.verdict === "ok" ? "◐ " : ""}
                        {b.label}
                      </span>
                      <span className="cl-hbar__track">
                        <span className="cl-hbar__fill" style={{ width: `${total ? (b.count / total) * 100 : 0}%` }} />
                      </span>
                      <b className="num">{b.count}</b>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
          <section className="cl-card" style={{ marginTop: 24 }}>
            <h2>Co działo się naprawdę</h2>
            <p style={{ fontSize: 22, margin: 0 }}>{truth.reveal}</p>
          </section>
        </main>
      </div>
    );
  }

  const ranking = standings.teams.slice(0, 8);
  return (
    <div className="cl-root">
      <main className="cl-proj">
        <h1>{title}</h1>
        <p style={{ fontSize: 28, margin: 0 }}>
          Wejdź na <strong>{host}/gra</strong> i wpisz kod <strong style={{ fontSize: 44, letterSpacing: 4 }}>{code}</strong>
        </p>
        <div className="cl-proj__grid cl-proj__grid--two">
          <section className="cl-card">
            <h2>Sprawy</h2>
            {rounds.map((r) => {
              const done = plays(r.id).filter((p) => p.state.result).length;
              const isOpen = open.has(r.id);
              return (
                <div key={r.id} className="cl-hbar is-progress">
                  <span className="cl-hbar__label">
                    {r.n}. {isOpen ? r.title : "🔒"}
                  </span>
                  <span className="cl-hbar__track">
                    <span className="cl-hbar__fill" style={{ width: `${isOpen && active.length ? (done / active.length) * 100 : 0}%` }} />
                  </span>
                  <b className="num">{isOpen ? `${done}/${active.length}` : ""}</b>
                </div>
              );
            })}
          </section>
          <section className="cl-card">
            <h2>Ranking drużyn</h2>
            {ranking.length === 0 ? (
              <p className="cl-muted">Pojawi się po pierwszych rozwiązanych sprawach.</p>
            ) : (
              <ol style={{ margin: 0, paddingLeft: 28, display: "flex", flexDirection: "column", gap: 10 }}>
                {ranking.map((t) => (
                  <li key={t.id} style={{ fontSize: 24 }}>
                    {t.emoji} {t.name} · <b className="num">{t.score} pkt</b> <span className="cl-muted cl-small">średnio na osobę</span>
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
