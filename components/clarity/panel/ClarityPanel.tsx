import { setClarityRevealAction, setClarityUnlockedAction } from "@/app/panel/gra/clarity-actions";
import { Card, Empty } from "@/components/panel/ui";
import { clarityConfigOf, openRounds, playsOfSession, stateOf } from "@/lib/clarity/data";
import { roundInsights, STEP_LABEL, talkingPoints, type Bar, type StepId } from "@/lib/clarity/insights";
import { EVIDENCE_LABEL, EVIDENCE_TABS } from "@/lib/clarity/model";
import { roundById } from "@/lib/clarity/rounds";
import { withoutKicked } from "@/lib/abtest/text";
import { TRUTH } from "@/lib/clarity/truth";
import type { GamePlayerRow } from "@/lib/game/data";
import { teamsOf } from "@/lib/game/data";

const STEPS: StepId[] = ["element", "signal", "hypothesis", "change"];

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-paper-2 px-4 py-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="num text-2xl font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

const MARK: Record<Bar["verdict"], string> = { best: "✓", ok: "◐", wrong: "" };

function HBars({ rows }: { rows: Bar[] }) {
  const total = rows.reduce((s, r) => s + r.count, 0);
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.map((r) => (
        <li key={r.id} className="grid grid-cols-[minmax(0,1.6fr)_minmax(60px,1fr)_56px] items-center gap-3 text-sm">
          <span className={r.verdict === "best" ? "font-semibold" : ""} title={r.label}>
            <span className="line-clamp-2">
              {MARK[r.verdict] && <span className="mr-1">{MARK[r.verdict]}</span>}
              {r.label}
            </span>
            {r.trap && <span className="block text-xs text-muted">pułapka: {r.trap}</span>}
          </span>
          <span className="h-3 overflow-hidden rounded-full bg-paper-3">
            <span className={`block h-full rounded-full ${r.verdict === "best" ? "bg-moss" : r.verdict === "ok" ? "bg-sky" : "bg-line-strong"}`} style={{ width: `${total ? (r.count / total) * 100 : 0}%` }} />
          </span>
          <span className="num text-right text-xs text-muted">
            {r.count} · {total ? Math.round((r.count / total) * 100) : 0}%
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Panel prowadzącego „Detektywa z mapą cieplną”: otwieranie spraw, odsłona na rzutniku i analityka wyborów klasy. */
export async function ClarityPanel({ gameId, players }: { gameId: number; players: GamePlayerRow[] }) {
  const [config, allRows, teams] = await Promise.all([clarityConfigOf(gameId), playsOfSession(gameId), teamsOf(gameId)]);
  const open = new Set(openRounds(config));
  const rounds = config.rounds.flatMap((id) => roundById(id) ?? []);
  const active = players.filter((p) => !p.kicked);
  const rows = withoutKicked(allRows, players);
  const byRound = new Map(rounds.map((r) => [r.id, rows.filter((x) => x.roundId === r.id).map((x) => ({ playerId: x.playerId, state: stateOf(x) }))]));
  const teamName = new Map(teams.map((t) => [t.id, `${t.emoji} ${t.name}`]));

  return (
    <>
      <Card title="Sprawy i rzutnik" i={3} aside={`Otwarte: ${open.size} z ${rounds.length}`}>
        <div className="mb-4 flex flex-wrap gap-2">
          <form action={setClarityUnlockedAction}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="unlocked" value={Math.min(rounds.length, config.unlocked + 1)} />
            <button type="submit" className="btn btn-primary" disabled={config.unlocked >= rounds.length}>
              ▶ Otwórz kolejną sprawę
            </button>
          </form>
          <form action={setClarityUnlockedAction}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="unlocked" value={rounds.length} />
            <button type="submit" className="btn btn-ghost">
              Otwórz wszystkie
            </button>
          </form>
          <form action={setClarityRevealAction}>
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
                <span className="num text-xs text-muted">{isOpen ? `🔓 ukończyło ${done}/${active.length}` : "🔒 zamknięta"}</span>
                {!isOpen ? (
                  <form action={setClarityUnlockedAction}>
                    <input type="hidden" name="id" value={gameId} />
                    <input type="hidden" name="unlocked" value={i + 1} />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Otwórz do tej
                    </button>
                  </form>
                ) : (
                  <form action={setClarityRevealAction}>
                    <input type="hidden" name="id" value={gameId} />
                    <input type="hidden" name="round" value={config.revealed === r.id ? "" : r.id} />
                    <button type="submit" className={config.revealed === r.id ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}>
                      {config.revealed === r.id ? "✓ Na rzutniku" : "Pokaż omówienie na rzutniku"}
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-muted">
          Rzutnik bez odsłony pokazuje ranking drużyn i postęp spraw. „Pokaż omówienie” wyświetla wybory klasy i to, co działo się naprawdę: włącz, gdy większość skończy.
        </p>
      </Card>

      <Card title="Analityka diagnoz" i={4} aside="Na żywo, po każdym kroku">
        {rounds.filter((r) => open.has(r.id)).length === 0 ? (
          <Empty>Otwórz pierwszą sprawę.</Empty>
        ) : (
          rounds
            .filter((r) => open.has(r.id))
            .map((r) => {
              const ins = roundInsights(r, byRound.get(r.id) ?? []);
              const points = talkingPoints(r, ins);
              const pctOr = (x: number | null) => (x === null ? "–" : `${x}%`);
              return (
                <section key={r.id} className="mb-8 border-b border-line pb-6 last:mb-0 last:border-0">
                  <h3 className="mb-1 text-lg font-semibold">
                    {r.n}. {r.title}
                  </h3>
                  <p className="mb-3 text-sm text-muted">Prawda: {TRUTH[r.id].truth}</p>
                  <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <Kpi label="Ukończyło" value={`${ins.finished}/${active.length}`} sub={`zaczęło: ${ins.started}`} />
                    <Kpi label="Trafny element" value={pctOr(ins.bestPct.element)} />
                    <Kpi label="Trafny sygnał" value={pctOr(ins.bestPct.signal)} />
                    <Kpi label="Trafna hipoteza" value={pctOr(ins.bestPct.hypothesis)} />
                    <Kpi label="Najlepsza zmiana" value={pctOr(ins.bestPct.change)} />
                    <Kpi label="Średnio pkt" value={ins.avgPoints === null ? "–" : String(ins.avgPoints)} sub="na 100" />
                  </div>
                  <div className="grid gap-6 lg:grid-cols-2">
                    {STEPS.map((s) => (
                      <div key={s}>
                        <h4 className="mb-2 text-sm font-semibold">
                          {STEP_LABEL[s]} ({ins.bars[s].reduce((a, b) => a + b.count, 0)})
                        </h4>
                        <HBars rows={ins.bars[s]} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-6 lg:grid-cols-2">
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">Najczęstsze błędy</h4>
                      {ins.topWrong.length === 0 ? (
                        <p className="text-sm text-muted">Na razie brak.</p>
                      ) : (
                        <ol className="list-decimal pl-5 text-sm">
                          {ins.topWrong.map((w) => (
                            <li key={`${w.step}:${w.label}`}>
                              <span className="text-muted">{STEP_LABEL[w.step]}:</span> {w.label} <b className="num">({w.count})</b>
                              {w.trap && <span className="text-xs text-muted"> · {w.trap}</span>}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">Dowody obejrzane przed diagnozą</h4>
                      <ul className="flex flex-col gap-1 text-sm">
                        {EVIDENCE_TABS.map((t) => (
                          <li key={t} className="flex justify-between gap-3">
                            <span>{EVIDENCE_LABEL[t]}</span>
                            <span className="num text-muted">{pctOr(ins.seen[t])}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-muted">
                        Wyniki testów: ✓ {ins.verdicts.win} · ≈ {ins.verdicts.flat} · ✗ {ins.verdicts.lose}
                        {ins.verdicts.skipped ? ` · bez testu ${ins.verdicts.skipped}` : ""}
                      </p>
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

      <Card title="Wyniki graczy" i={5} aside="Punkty ze sprawy · ✓ diagnoza/hipoteza/zmiana">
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
                        const mark = (ok: boolean) => (ok ? "✓" : "✗");
                        return (
                          <td key={r.id} className="num py-2 pr-3">
                            {!s ? (
                              <span className="text-muted">—</span>
                            ) : !res ? (
                              <span className="text-muted">krok {s.step + 1}/3…</span>
                            ) : (
                              <span title={res.lines.map((l) => `${l.label}: ${l.earned}/${l.max}`).join("\n")}>
                                {res.points}{" "}
                                <span className="text-xs text-muted">
                                  {mark(res.correct.element && res.correct.signal)}
                                  {mark(res.correct.hypothesis)}
                                  {mark(res.correct.change)}
                                </span>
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
