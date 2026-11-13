import { campaignsOfSession, configOf } from "@/lib/ads/data";
import { commonErrors } from "@/lib/ads/grade";
import type { Grade } from "@/lib/ads/model";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";

/**
 * Rzutnik symulatora: kod do dołączenia i najczęstsze błędy do omówienia. Bez rankingu (decyzja prowadzącego).
 * Odświeża się co 15 s (meta refresh), bo to zwykła strona serwerowa.
 */
export async function AdsProjector({ gameId, code, host, title }: { gameId: number; code: string; host: string; title: string }) {
  const [config, campaigns] = await Promise.all([configOf(gameId), campaignsOfSession(gameId)]);
  const active = SCENARIO_LIST.filter((s) => config.scenarios.includes(s.id));
  return (
    <div className="ads-root">
      <meta httpEquiv="refresh" content="15" />
      <main className="ads-home" style={{ width: "min(1400px, 100%)" }}>
        <header className="ads-home__head">
          <h1>{title}</h1>
          <p style={{ fontSize: 28, color: "var(--ads-ink)" }}>
            Wejdź na <strong>{host}/gra</strong> i wpisz kod <strong style={{ fontSize: 44, letterSpacing: 4 }}>{code}</strong>
          </p>
        </header>
        <div className="ads-cards" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(active.length, 3))}, minmax(0, 1fr))` }}>
          {active.map((s) => {
            const grades = campaigns.filter((c) => c.scenarioId === s.id && c.grade).map((c) => c.grade as Grade);
            const list = commonErrors(grades).slice(0, 6);
            return (
              <section key={s.id} className="ads-card">
                <h3 style={{ fontSize: 22 }}>{s.title}</h3>
                <p className="ads-muted">{grades.length} opublikowanych kampanii</p>
                {list.length === 0 ? (
                  <p className="ads-muted">Błędy pojawią się po pierwszych publikacjach.</p>
                ) : (
                  <ol style={{ fontSize: 18, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                    {list.map((e) => (
                      <li key={e.id}>
                        {e.label} <span className="ads-muted">· {e.failPct}%</span>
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
