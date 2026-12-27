import Link from "next/link";
import { advanceAdsDays, setAdsPacing, setAdsScenarios } from "@/app/panel/gra/ads-actions";
import { Card, Empty } from "@/components/panel/ui";
import { campaignsOfSession, configOf } from "@/lib/ads/data";
import { commonErrors } from "@/lib/ads/grade";
import { slideHref } from "@/lib/ads/labels";
import type { Grade } from "@/lib/ads/model";
import { presets, SCENARIO_LIST, scenarioFor } from "@/lib/ads/scenarios";
import type { GamePlayerRow } from "@/lib/game/data";

const KIND = { brief: "Brief", fix: "Napraw konto", rounds: "Rundy" } as const;

/** Panel prowadzącego dla sesji symulatora: wybór zadań, tempo rund, postępy studentów i najczęstsze błędy. */
export async function AdsPanel({ gameId, players }: { gameId: number; players: GamePlayerRow[] }) {
  const [config, campaigns] = await Promise.all([configOf(gameId), campaignsOfSession(gameId)]);
  const active = SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
  const roundsScenario = active.map((s) => scenarioFor(s.id, 0)).find((s) => s?.rounds);
  const r = roundsScenario?.rounds;
  const effectiveDay = r ? Math.min(r.lastDay, Math.max(r.firstDay, config.simDay)) : null;

  return (
    <>
      <Card title="Zadania w symulatorze" i={3} aside={`Wersja ustawień: ${config.rev}`}>
        <div className="mb-4 flex flex-wrap gap-2">
          {presets.map((p) => {
            const on = p.scenarios.length === config.scenarios.length && p.scenarios.every((id) => config.scenarios.includes(id));
            return (
              <form key={p.id} action={setAdsScenarios}>
                <input type="hidden" name="id" value={gameId} />
                <input type="hidden" name="preset" value={p.id} />
                <button type="submit" className={on ? "btn btn-primary" : "btn btn-ghost"} aria-pressed={on}>
                  {on ? `✓ ${p.label}` : p.label}
                </button>
              </form>
            );
          })}
        </div>
        {/* key: po wyborze zestawu lista checkboxów montuje się od nowa, inaczej zostają stare zaznaczenia (defaultChecked). */}
        <form key={config.rev} action={setAdsScenarios} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={gameId} />
          {SCENARIO_LIST.map((s) => (
            <label key={s.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="scenario" value={s.id} defaultChecked={config.scenarios.includes(s.id)} className="mt-1" />
              <span>
                <strong>{s.title}</strong> <span className="text-xs text-muted">· {KIND[s.kind]} · ok. {s.minutes} min · {s.maxPoints} pkt</span>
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
      </Card>

      <Card title="Rundy optymalizacji" i={4} aside="Wspólny dzień symulacji dla całej grupy">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <form action={setAdsPacing} className="flex items-center gap-2">
            <input type="hidden" name="id" value={gameId} />
            <select name="pacing" aria-label="Kto przewija dni" defaultValue={config.pacing} className="input w-56 py-1">
              <option value="lecturer">Dni przewija prowadzący</option>
              <option value="self">Każdy we własnym tempie</option>
            </select>
            <button type="submit" className="btn btn-ghost btn-sm">
              Zapisz
            </button>
          </form>
          {config.pacing === "lecturer" && (
            <>
              <span className="num ml-2">
                Dzień rund: <strong>{effectiveDay ?? config.simDay}</strong>
                {r ? ` z ${r.lastDay}` : ""}
              </span>
              {[1, 3].map((by) => (
                <form key={by} action={advanceAdsDays}>
                  <input type="hidden" name="id" value={gameId} />
                  <input type="hidden" name="by" value={r && config.simDay < r.firstDay ? r.firstDay - config.simDay + by : by} />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Przewiń +{by} {by === 1 ? "dzień" : "dni"}
                  </button>
                </form>
              ))}
              <form action={advanceAdsDays}>
                <input type="hidden" name="id" value={gameId} />
                <input type="hidden" name="by" value={0} />
                <input type="hidden" name="reset" value="1" />
                <button type="submit" className="btn btn-ghost btn-sm">
                  Od początku
                </button>
              </form>
            </>
          )}
        </div>
        {r && <p className="mt-2 text-xs text-muted">Studenci widzą wyniki od dnia {r.firstDay}. Decyzje działają od następnego dnia. Ocena liczy się po dniu {r.lastDay}.</p>}
      </Card>

      <Card title="Postępy studentów" i={5} aside="Procent z oceny konfiguracji (rundy: po ostatnim dniu)">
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
                        const c = campaigns.find((x) => x.playerId === p.id && x.scenarioId === s.id);
                        return (
                          <td key={s.id} className="num py-2 pr-3">
                            {!c ? (
                              <span className="text-muted">—</span>
                            ) : (
                              <Link href={`/panel/gra/${gameId}/kampania/${c.id}`} className="hover:text-accent">
                                {c.grade ? `${c.grade.pct}% · ${c.grade.points} pkt` : c.published ? "trwa" : "szkic"}
                                {c.publishes > 1 ? ` (${c.publishes}×)` : ""}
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

      <Card title="Najczęstsze błędy" i={6} aside="Do omówienia po zadaniu">
        {active.map((s) => {
          const grades = campaigns.filter((c) => c.scenarioId === s.id && c.grade).map((c) => c.grade as Grade);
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
