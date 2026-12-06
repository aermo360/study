import Link from "next/link";
import { setAutoScenariosAction } from "@/app/panel/gra/auto-actions";
import { Card, Empty } from "@/components/panel/ui";
import { commonErrors } from "@/lib/ads/grade";
import { slideHref } from "@/lib/ads/labels";
import type { Grade } from "@/lib/ads/model";
import { autoConfigOf, workspacesOfSession } from "@/lib/auto/data";
import { AUTO_PRESETS, AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";
import type { GamePlayerRow } from "@/lib/game/data";

const KIND: Record<string, string> = { brief: "Brief → scenariusz", fix: "Napraw scenariusz" };

/** Panel prowadzącego dla sesji automatyzacji z AI: wybór zadań, postępy studentów i najczęstsze błędy. */
export async function AutoPanel({ gameId, players }: { gameId: number; players: GamePlayerRow[] }) {
  const [config, rows] = await Promise.all([autoConfigOf(gameId), workspacesOfSession(gameId)]);
  const active = AUTO_SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
  return (
    <>
      <Card title="Zadania z automatyzacji" i={3} aside={`Wersja ustawień: ${config.rev}`}>
        <div className="mb-4 flex flex-wrap gap-2">
          {AUTO_PRESETS.map((p) => {
            const on = p.scenarios.length === config.scenarios.length && p.scenarios.every((id) => config.scenarios.includes(id));
            return (
              <form key={p.id} action={setAutoScenariosAction}>
                <input type="hidden" name="id" value={gameId} />
                <input type="hidden" name="preset" value={p.id} />
                <button type="submit" className={on ? "btn btn-primary" : "btn btn-ghost"} aria-pressed={on}>
                  {on ? `✓ ${p.label}` : p.label}
                </button>
              </form>
            );
          })}
        </div>
        <form key={config.rev} action={setAutoScenariosAction} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={gameId} />
          {AUTO_SCENARIO_LIST.map((s) => (
            <label key={s.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="scenario" value={s.id} defaultChecked={config.scenarios.includes(s.id)} className="mt-1" />
              <span>
                <strong>{s.title}</strong>{" "}
                <span className="text-xs text-muted">
                  · {KIND[s.kind] ?? s.kind} · ok. {s.minutes} min · {s.maxPoints} pkt
                </span>
                <br />
                <span className="text-muted">{s.lead}</span>
              </span>
            </label>
          ))}
          <div>
            <button type="submit" className="btn btn-primary btn-sm">
              Zapisz wybór
            </button>
          </div>
        </form>
        <p className="mt-3 text-xs text-muted">
          Zadania przejrzysz bez gry w <Link href="/symulator/automatyzacje" className="text-accent">piaskownicy automatyzacji</Link> (z wzorcowymi rozwiązaniami).
        </p>
      </Card>

      <Card title="Postępy studentów" i={4} aside="Ocena ostatniej włączonej wersji scenariusza">
        {players.length === 0 ? (
          <Empty>Nikt jeszcze nie dołączył.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 pr-3">Student</th>
                  {active.map((s) => (
                    <th key={s.id} className="py-2 pr-3">
                      {s.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {players
                  .filter((p) => !p.kicked)
                  .map((p) => (
                    <tr key={p.id} className="border-t border-line">
                      <td className="py-2 pr-3">
                        {p.emoji} {p.nickname}
                      </td>
                      {active.map((s) => {
                        const w = rows.find((x) => x.playerId === p.id && x.scenarioId === s.id);
                        return (
                          <td key={s.id} className="num py-2 pr-3">
                            {!w ? (
                              <span className="text-muted">—</span>
                            ) : (
                              <Link href={`/panel/gra/${gameId}/automatyzacje/${w.id}`} className="hover:text-accent">
                                {w.grade ? `${w.grade.pct}% · ${w.grade.points} pkt` : "szkic"}
                                {w.publishes > 1 ? ` (${w.publishes}×)` : ""}
                              </Link>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Najczęstsze błędy" i={5} aside="Do omówienia po zadaniu">
        {active.map((s) => {
          const grades = rows.filter((w) => w.scenarioId === s.id && w.grade).map((w) => w.grade as Grade);
          const list = commonErrors(grades).slice(0, 8);
          return (
            <div key={s.id} className="mb-5">
              <h3 className="mb-2 text-sm font-semibold">
                {s.title} <span className="text-xs font-normal text-muted">· {grades.length} ocenionych</span>
              </h3>
              {list.length === 0 ? (
                <p className="text-sm text-muted">Brak danych.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {list.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 text-sm">
                      <span className="w-72 shrink-0 truncate">{e.label}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-3">
                        <span className="block h-full rounded-full bg-accent" style={{ width: `${e.failPct}%` }} />
                      </span>
                      <span className="num w-12 text-right text-xs text-muted">{e.failPct}%</span>
                      {e.slide && (
                        <a href={slideHref(e.slide)} target="_blank" rel="noreferrer" className="text-xs text-accent">
                          slajd
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </Card>
    </>
  );
}
