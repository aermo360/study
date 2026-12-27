import Link from "next/link";
import { nextAgencyRound, setAgencyLimits, setCrisisEvent } from "@/app/panel/gra/agency-actions";
import { Card, Empty } from "@/components/panel/ui";
import { clientById } from "@/lib/agency/clients";
import * as data from "@/lib/agency/data";
import { agencyEvent } from "@/lib/agency/events";
import { phaseOf } from "@/lib/agency/phase";
import { rankingOf } from "@/lib/agency/ranking";
import { CRISIS_EVENTS, LIMIT_RANGE, ROUNDS, eventOf } from "@/lib/agency/rules";
import { clockOf, type GameSessionRow } from "@/lib/game/data";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

/** Panel prowadzącego „Wojny agencji”: runda, wydarzenie kryzysu, agencje i ich zlecenia z podglądem kampanii. */
export async function AgencyPanel({ session }: { session: GameSessionRow }) {
  const gameId = session.id;
  const state = await data.stateOf(gameId);
  const [{ round, event }, rank, campaigns] = await Promise.all([phaseOf(session, state), rankingOf(gameId), data.campaignsOfSession(gameId)]);
  const info = ROUNDS.find((r) => r.id === round)!;
  const { status } = clockOf(session);
  return (
    <Card title="Wojna agencji" i={3} aside="Rundy idą same z zegarem; możesz je przyspieszyć">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span>
          Runda <strong>{round}/4</strong>: {info.name}
          {event && (
            <>
              {" "}
              · wydarzenie: <strong>{agencyEvent(event)?.title}</strong>
            </>
          )}
        </span>
        {round < 4 && status !== "lobby" && status !== "finished" && (
          <form action={nextAgencyRound}>
            <input type="hidden" name="id" value={gameId} />
            <input type="hidden" name="from" value={round} />
            <button type="submit" className="btn btn-ghost btn-sm">
              Następna runda teraz →
            </button>
          </form>
        )}
        <form action={setCrisisEvent} className="flex items-center gap-2">
          <input type="hidden" name="id" value={gameId} />
          <label className="text-muted">Kryzys w rundzie 3:</label>
          <select name="event" aria-label="Wydarzenie w grze" key={`ev-${state.crisisEvent}`} defaultValue={eventOf(3, state.crisisEvent, gameId)!} className="input w-auto py-1">
            {CRISIS_EVENTS.map((e) => (
              <option key={e} value={e}>
                {agencyEvent(e)?.icon} {agencyEvent(e)?.title}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-ghost btn-sm">
            Ustaw
          </button>
        </form>
      </div>
      <form action={setAgencyLimits} className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <input type="hidden" name="id" value={gameId} />
        <span className="text-muted">Przetarg (działa od razu, bez restartu gry):</span>
        <label className="flex items-center gap-1">
          agencji na klienta
          <input name="maxPerClient" type="number" min={LIMIT_RANGE.perClient[0]} max={LIMIT_RANGE.perClient[1]} defaultValue={state.maxPerClient} className="input w-16 py-1" key={`pc-${state.maxPerClient}`} />
        </label>
        <label className="flex items-center gap-1">
          otwartych zleceń na agencję
          <input name="maxActive" type="number" min={LIMIT_RANGE.active[0]} max={LIMIT_RANGE.active[1]} defaultValue={state.maxActive} className="input w-16 py-1" key={`ac-${state.maxActive}`} />
        </label>
        <button type="submit" className="btn btn-ghost btn-sm">
          Zapisz limity
        </button>
      </form>
      {rank.standings.length === 0 ? (
        <Empty>Agencje pojawią się, gdy studenci dołączą.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-3">#</th>
                <th className="py-1 pr-3">Agencja</th>
                <th className="py-1 pr-3">Gotówka</th>
                <th className="py-1 pr-3">Reputacja</th>
                <th className="py-1">Zlecenia (ocena, przychód, podgląd kampanii)</th>
              </tr>
            </thead>
            <tbody>
              {rank.standings.map((t) => (
                <tr key={t.id} className="border-t border-line align-top">
                  <td className="py-2 pr-3">{t.rank}</td>
                  <td className="py-2 pr-3">
                    {t.emoji} {t.name}
                  </td>
                  <td className="num py-2 pr-3">
                    {zl(t.cash)}
                    {t.spent > 0 && <span className="text-muted"> (usługi −{zl(t.spent)})</span>}
                  </td>
                  <td className="py-2 pr-3">{"★".repeat(t.stars) || "—"}</td>
                  <td className="py-2">
                    <ul className="flex flex-col gap-1">
                      {rank.contracts
                        .filter((k) => k.teamId === t.id && k.status !== "dropped")
                        .map((k) => (
                          <li key={k.id}>
                            <strong>{clientById(k.clientId)?.name ?? k.clientId}</strong>{" "}
                            {k.status === "published" ? (
                              <span>
                                {k.pct}% · {zl(k.earned)}
                                {rank.bonuses.has(`${k.teamId}:${k.clientId}`) && ` + ${zl(rank.bonuses.get(`${k.teamId}:${k.clientId}`)!)} „klient poleca”`} · zysk klienta {zl(k.profit)}
                                {k.rejected > 0 && ` · odrzucone reklamy: ${k.rejected}`}
                              </span>
                            ) : (
                              <span className="text-muted">w trakcie</span>
                            )}{" "}
                            {campaigns
                              .filter((c) => c.contractId === k.id)
                              .map((c) => (
                                <Link key={c.id} href={`/panel/gra/${gameId}/kampania/${c.id}`} className="mr-2 underline">
                                  {c.platform}
                                </Link>
                              ))}
                          </li>
                        ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
