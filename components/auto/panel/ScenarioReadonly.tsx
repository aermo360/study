import { GradeView } from "@/components/gtm/GtmWorkspace";
import type { Grade } from "@/lib/ads/model";
import type { AutoDoc, ParamValue } from "@/lib/auto/model";
import { ERROR_LABELS, MODULE_DEFS, OP_LABELS, SCHEDULE_LABELS, moduleTitle } from "@/lib/auto/modules";

const GRADE_NOTE = "Ocena uruchamia scenariusz na wszystkich danych zadania (także ukrytych) i sprawdza efekty.";

const text = (v: ParamValue): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "tak" : "") : v.map((r) => `${r.name}=${r.value}`).join("; "));

/** Scenariusz studenta tylko do odczytu (panel prowadzącego): ocena, harmonogram, moduły z polami i połączenia z filtrami. */
export function ScenarioReadonly({ doc, grade, maxPoints, draftOnly }: { doc: AutoDoc; grade: Grade | null; maxPoints: number; draftOnly: boolean }) {
  const sc = doc.scenario;
  const title = (id: number) => {
    const m = sc.modules.find((x) => x.id === id);
    return m ? `${m.id}. ${moduleTitle(m)}` : `${id}. (usunięty)`;
  };
  const schedule = sc.schedule.every === "week" ? `Co tydzień: ${sc.schedule.day}, ${sc.schedule.time}` : sc.schedule.every === "instant" || sc.schedule.every === "once" ? SCHEDULE_LABELS[sc.schedule.every] : `${SCHEDULE_LABELS[sc.schedule.every]}, ${sc.schedule.time}`;
  return (
    <div className="gtm-root auto-root" style={{ minHeight: 0, background: "transparent" }}>
      {draftOnly && <div className="gtm-msg">Student jeszcze nie włączył scenariusza: poniżej szkic z obszaru roboczego.</div>}
      {grade && (
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h2>Ocena</h2>
          </div>
          <div className="gtm-card__body">
            <GradeView grade={grade} maxPoints={maxPoints} note={GRADE_NOTE} />
          </div>
        </section>
      )}
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{sc.name || "Scenariusz bez nazwy"}</h2>
        </div>
        <div className="gtm-card__body gtm-small">Harmonogram: {schedule}</div>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Moduły ({sc.modules.length})</h2>
        </div>
        <table className="gtm-table">
          <thead>
            <tr>
              <th>Moduł</th>
              <th>Pola</th>
              <th>Obsługa błędu</th>
            </tr>
          </thead>
          <tbody>
            {sc.modules.map((m) => {
              const def = MODULE_DEFS[m.type];
              const label = (key: string) => def.fields.find((f) => f.key === key)?.label ?? key;
              return (
                <tr key={m.id}>
                  <td>
                    <strong>{m.id}.</strong> {moduleTitle(m)}
                    {def.trigger && <span className="gtm-badge">wyzwalacz</span>}
                  </td>
                  <td className="gtm-small">
                    {Object.entries(m.params).map(([k, v]) => {
                      const t = text(v);
                      return t ? (
                        <div key={k} style={{ fontFamily: "var(--gtm-mono)", wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                          {label(k)}: {t}
                        </div>
                      ) : null;
                    })}
                  </td>
                  <td className="gtm-small">
                    {ERROR_LABELS[m.onError] ?? m.onError}
                    {m.fallback && m.fallback.length > 0 && <div>zastępcze: {m.fallback.map((r) => `${r.name}=${r.value}`).join("; ")}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Połączenia ({sc.links.length})</h2>
        </div>
        <table className="gtm-table">
          <tbody>
            {sc.links.map((l) => (
              <tr key={`${l.from}-${l.to}`}>
                <td>
                  {title(l.from)} → {title(l.to)}
                </td>
                <td className="gtm-small">
                  {l.filter ? (
                    <>
                      <strong>{l.filter.label || "Filtr"}</strong>:{" "}
                      {l.filter.groups.map((g) => g.map((c) => `${c.left} ${OP_LABELS[c.op] ?? c.op} ${c.right}`.trim()).join(" i ")).join(" lub ") || "bez warunków"}
                    </>
                  ) : (
                    "bez filtra"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
