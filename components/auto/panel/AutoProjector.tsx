import { commonErrors } from "@/lib/ads/grade";
import type { Grade } from "@/lib/ads/model";
import { autoConfigOf, workspacesOfSession } from "@/lib/auto/data";
import { AUTO_SCENARIO_LIST } from "@/lib/auto/scenarios";

/** Rzutnik automatyzacji z AI: kod do dołączenia i najczęstsze błędy. Bez rankingu. Odświeża się co 15 s. */
export async function AutoProjector({ gameId, code, host, title }: { gameId: number; code: string; host: string; title: string }) {
  const [config, rows] = await Promise.all([autoConfigOf(gameId), workspacesOfSession(gameId)]);
  const active = AUTO_SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
  return (
    <div className="gtm-root auto-root">
      <meta httpEquiv="refresh" content="15" />
      <main className="gtm-home" style={{ maxWidth: 1400 }}>
        <h1 style={{ fontWeight: 400, fontSize: 36, margin: "8px 0" }}>{title}</h1>
        <p style={{ fontSize: 28 }}>
          Wejdź na <strong>{host}/gra</strong> i wpisz kod <strong style={{ fontSize: 44, letterSpacing: 4 }}>{code}</strong>
        </p>
        <div className="gtm-home__grid" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(active.length, 3))}, minmax(0, 1fr))` }}>
          {active.map((s) => {
            const grades = rows.filter((w) => w.scenarioId === s.id && w.grade).map((w) => w.grade as Grade);
            const list = commonErrors(grades).slice(0, 6);
            return (
              <section key={s.id} className="gtm-home__card">
                <h3 style={{ fontSize: 22 }}>{s.title}</h3>
                <p>{grades.length} włączonych scenariuszy</p>
                {list.length === 0 ? (
                  <p>Błędy pojawią się po pierwszych włączeniach.</p>
                ) : (
                  <ol style={{ fontSize: 18, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 8, margin: "10px 0 0" }}>
                    {list.map((e) => (
                      <li key={e.id}>
                        {e.label} <span className="gtm-muted">· {e.failPct}%</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
