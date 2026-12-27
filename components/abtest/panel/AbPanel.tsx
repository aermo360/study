import { setAbRevealAction, setAbUnlockedAction } from "@/app/panel/gra/abtest-actions";
import { Card, Empty } from "@/components/panel/ui";
import { abConfigOf, openRounds, playsOfSession, stateOf } from "@/lib/abtest/data";
import { roundInsights, talkingPoints, type RoundInsights } from "@/lib/abtest/insights";
import { roundById, TRUTH_LINE } from "@/lib/abtest/rounds";
import { withoutKicked } from "@/lib/abtest/text";
import type { GamePlayerRow } from "@/lib/game/data";
import { teamsOf } from "@/lib/game/data";

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-paper-2 px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="num text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

function HBars({ rows, total }: { rows: Array<{ id: string; label: string; count: number; right: boolean }>; total: number }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.map((r) => (
        <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_minmax(80px,1.3fr)_56px] items-center gap-3 text-sm">
          <span className={r.right ? "font-semibold" : ""}>
            {r.right ? "✓ " : ""}
            {r.label}
          </span>
          <span className="h-3 overflow-hidden rounded-full bg-paper-3">
            <span className={`block h-full rounded-full ${r.right ? "bg-moss" : "bg-line-strong"}`} style={{ width: `${total ? (r.count / total) * 100 : 0}%` }} />
          </span>
          <span className="num text-right text-xs text-muted">
            {r.count} · {total ? Math.round((r.count / total) * 100) : 0}%
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Histogram dni zatrzymania: trafne (zielone, ✓) i nietrafne (✗) decyzje, słupki z przerwą. */
function StopHistogram({ ins }: { ins: RoundInsights }) {
  const max = Math.max(1, ...ins.stopDays.map((d) => d.right + d.wrong));
  return (
    <div>
      <div className="flex h-28 items-end gap-[3px] border-b border-line-strong">
        {ins.stopDays.map((d) => (
          <div key={d.day} className="flex min-w-0 flex-1 flex-col-reverse gap-[2px]" title={`Dzień ${d.day}: ✓ ${d.right} · ✗ ${d.wrong}`}>
            {d.right > 0 && <span className="rounded-t-[3px] bg-moss" style={{ height: `${(d.right / max) * 100}px` }} />}
            {d.wrong > 0 && <span className="rounded-t-[3px] bg-accent" style={{ height: `${(d.wrong / max) * 100}px` }} />}
          </div>
        ))}
      </div>
      <div className="flex gap-[3px] text-[11px] text-muted">
        {ins.stopDays.map((d) => (
          <span key={d.day} className="flex-1 text-center">
            {d.day}
          </span>
        ))}
      </div>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-moss" />✓ trafna decyzja
        </span>
        <span>
          <i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-accent" />✗ nietrafna
        </span>
        <span>oś: dzień zatrzymania testu</span>
      </div>
    </div>
  );
}

/** Panel prowadzącego „Wyścigu wariantów”: otwieranie rund, odsłona na rzutniku i analityka decyzji klasy. */
export async function AbPanel({ gameId, players }: { gameId: number; players: GamePlayerRow[] }) {
  const [config, allRows, teams] = await Promise.all([abConfigOf(gameId), playsOfSession(gameId), teamsOf(gameId)]);
  const open = new Set(openRounds(config));
  const rounds = config.rounds.flatMap((id) => roundById(id) ?? []);
  const active = players.filter((p) => !p.kicked);
  const rows = withoutKicked(allRows, players);
  const byRound = new Map(rounds.map((r) => [r.id, rows.filter((x) => x.roundId === r.id).map((x) => ({ playerId: x.playerId, state: stateOf(x) }))]));
  const teamName = new Map(teams.map((t) => [t.id, `${t.emoji} ${t.name}`]));

  return (
    <>
      <Card title="Rundy i rzutnik" i={3} aside={`Otwarte: ${open.size} z ${rounds.length}`}>
        <div className="mb-4 flex flex-wrap gap-2">
          <form action={setAbUnlockedAction}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="unlocked" value={Math.min(rounds.length, config.unlocked + 1)} />
            <button type="submit" className="btn btn-primary" disabled={config.unlocked >= rounds.length}>
              ▶ Otwórz kolejną rundę
            </button>
          </form>
          <form action={setAbUnlockedAction}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="unlocked" value={rounds.length} />
            <button type="submit" className="btn btn-ghost">
              Otwórz wszystkie
            </button>
          </form>
          <form action={setAbRevealAction}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="round" value="" />
            <button type="submit" className={config.revealed ? "btn btn-ghost" : "btn btn-ghost opacity-60"} disabled={!config.revealed}>
              Rzutnik: wróć do rankingu
            </button>
          </form>
        </div>
        <ol className="flex flex-col divide-y divide-line">
          {rounds.map((r, i) => {
            const plays = byRound.get(r.id) ?? [];
            const done = plays.filter((p) => p.state.result).length;
            const isOpen = open.has(r.id);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="num w-6 text-muted">{r.n}.</span>
                <span className="min-w-56 flex-1">
                  <strong>{r.title}</strong> <span className="text-muted">· {r.lesson}</span>
                </span>
                <span className="num text-xs text-muted">
                  {isOpen ? `🔓 ukończyło ${done}/${active.length}` : "🔒 zamknięta"}
                </span>
                {!isOpen ? (
                  <form action={setAbUnlockedAction}>
                    <input type="hidden" name="id" value={gameId} />
                    <input type="hidden" name="unlocked" value={i + 1} />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Otwórz do tej
                    </button>
                  </form>
                ) : (
                  <form action={setAbRevealAction}>
                    <input type="hidden" name="id" value={gameId} />
                    <input type="hidden" name="round" value={config.revealed === r.id ? "" : r.id} />
                    <button type="submit" className={config.revealed === r.id ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}>
                      {config.revealed === r.id ? "✓ Na rzutniku" : "Pokaż wyniki na rzutniku"}
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-muted">
          Rzutnik bez odsłony pokazuje ranking drużyn i postęp rund. „Pokaż wyniki” wyświetla prawdę rundy i decyzje klasy: włącz dopiero, gdy większość skończy.
        </p>
      </Card>

      <Card title="Analityka decyzji" i={4} aside="Na żywo, po każdej decyzji">
        {rounds.filter((r) => open.has(r.id)).length === 0 ? (
          <Empty>Otwórz pierwszą rundę.</Empty>
        ) : (
          rounds
            .filter((r) => open.has(r.id))
            .map((r) => {
              const ins = roundInsights(r, byRound.get(r.id) ?? []);
              const points = talkingPoints(r, ins);
              return (
                <section key={r.id} className="mb-8 border-b border-line pb-6 last:mb-0 last:border-0">
                  <h3 className="mb-1 text-lg font-semibold">
                    {r.n}. {r.title}
                  </h3>
                  <p className="mb-3 text-sm text-muted">Prawda: {TRUTH_LINE[r.id]}</p>
                  <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    <Kpi label="Ukończyło" value={`${ins.finished}/${active.length}`} sub={`zaczęło: ${ins.started}`} />
                    <Kpi label="Trafna decyzja" value={ins.correctDecisionPct === null ? "–" : `${ins.correctDecisionPct}%`} />
                    <Kpi label="Trafny typ na oko" value={ins.correctPredictionPct === null ? "–" : `${ins.correctPredictionPct}%`} />
                    <Kpi label="Średnio pkt" value={ins.avgPoints === null ? "–" : String(ins.avgPoints)} sub="na 100" />
                    {r.kind === "race" && <Kpi label="Śr. dzień stopu" value={ins.avgDay === null ? "–" : ins.avgDay.toLocaleString("pl-PL")} sub={`z ${r.maxDays}`} />}
                    {r.kind === "race" && <Kpi label="Fałszywi zwycięzcy" value={String(ins.falseWinners)} sub="ogłoszeni bez 95% pewności" />}
                    {r.kind === "race" && <Kpi label="Mediana szansy B" value={ins.medianChance === null ? "–" : `${Math.round(ins.medianChance)}%`} sub="w chwili stopu" />}
                  </div>
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">Decyzje ({ins.finished})</h4>
                      <HBars rows={ins.decisions} total={ins.finished} />
                      <h4 className="mb-2 mt-4 text-sm font-semibold">Typ na oko ({ins.started})</h4>
                      <HBars rows={ins.predictions} total={ins.started} />
                    </div>
                    <div>
                      {r.kind === "race" && (
                        <>
                          <h4 className="mb-2 text-sm font-semibold">Kiedy zatrzymywali test</h4>
                          <StopHistogram ins={ins} />
                        </>
                      )}
                      <h4 className="mb-2 mt-4 text-sm font-semibold">Intuicja kontra dane</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="rounded-lg bg-moss-soft p-2">
                          ✓ typ, ✓ decyzja: <b className="num">{ins.intuition.bothRight}</b>
                        </div>
                        <div className="rounded-lg bg-sky-soft p-2">
                          ✗ typ, ✓ decyzja: <b className="num">{ins.intuition.dataFixed}</b>
                        </div>
                        <div className="rounded-lg bg-amber-soft p-2">
                          ✓ typ, ✗ decyzja: <b className="num">{ins.intuition.dataMisled}</b>
                        </div>
                        <div className="rounded-lg bg-accent-soft p-2">
                          ✗ typ, ✗ decyzja: <b className="num">{ins.intuition.bothWrong}</b>
                        </div>
                      </div>
                      {ins.questions.length > 0 && (
                        <>
                          <h4 className="mb-2 mt-4 text-sm font-semibold">Pytania liczbowe</h4>
                          <ul className="flex flex-col gap-1 text-sm">
                            {ins.questions.map((q) => (
                              <li key={q.id} className="flex justify-between gap-3">
                                <span>{q.label}</span>
                                <span className="num text-muted">{q.rightPct === null ? "–" : `${q.rightPct}% dobrze`}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </div>
                  {points.length > 0 && (
                    <div className="mt-4 rounded-xl bg-paper-2 p-3">
                      <h4 className="mb-1 text-sm font-semibold">Do omówienia</h4>
                      <ul className="list-disc pl-5 text-sm">
                        {points.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              );
            })
        )}
      </Card>

      <Card title="Wyniki graczy" i={5} aside="Punkty z rundy · dzień zatrzymania · ✓/✗ decyzja">
        {active.length === 0 ? (
          <Empty>Nikt jeszcze nie dołączył.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 pr-3">Gracz</th>
                  <th className="py-2 pr-3">Drużyna</th>
                  {rounds.map((r) => (
                    <th key={r.id} className="py-2 pr-3">
                      {r.n}. {r.title}
                    </th>
                  ))}
                  <th className="py-2 pr-3 text-right">Razem</th>
                </tr>
              </thead>
              <tbody>
                {active.map((p) => {
                  let sum = 0;
                  return (
                    <tr key={p.id} className="border-t border-line">
                      <td className="py-2 pr-3">
                        {p.emoji} {p.nickname}
                      </td>
                      <td className="py-2 pr-3 text-muted">{teamName.get(p.teamId) ?? ""}</td>
                      {rounds.map((r) => {
                        const s = (byRound.get(r.id) ?? []).find((x) => x.playerId === p.id)?.state;
                        const res = s?.result;
                        if (res) sum += res.points;
                        return (
                          <td key={r.id} className="num py-2 pr-3">
                            {!s ? (
                              <span className="text-muted">—</span>
                            ) : !res ? (
                              <span className="text-muted">{r.kind === "race" ? `dzień ${s.day}…` : "w trakcie"}</span>
                            ) : (
                              <span title={res.lines.map((l) => `${l.label}: ${l.earned}/${l.max}`).join("\n")}>
                                {res.correctDecision ? "✓" : "✗"} {res.points}
                                {r.kind === "race" ? <span className="text-xs text-muted"> · d{s.day}</span> : null}
                                {s.afterReveal && (
                                  <span className="text-xs text-accent" title="Decyzja zapisana po pokazaniu omówienia na rzutniku">
                                    {" "}
                                    po odsłonie
                                  </span>
                                )}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="num py-2 pr-3 text-right font-semibold">{sum}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
