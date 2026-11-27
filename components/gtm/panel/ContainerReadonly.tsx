import type { Grade } from "@/lib/ads/model";
import { buildUtmUrl } from "@/lib/gtm/checks";
import { OP_LABELS, TAG_DEFS, TRIGGER_DEFS, VARIABLE_DEFS } from "@/lib/gtm/defs";
import { allTriggers, type GtmDoc, type ParamRow } from "@/lib/gtm/model";
import { GradeView } from "../GtmWorkspace";

/** Kontener studenta tylko do odczytu (panel prowadzącego): ocena, tagi z regułami, reguły, zmienne, linki UTM. */
export function ContainerReadonly({ doc, grade, maxPoints, draftOnly }: { doc: GtmDoc; grade: Grade | null; maxPoints: number; draftOnly: boolean }) {
  const c = doc.container;
  const trig = (id: string) => allTriggers(c).find((t) => t.id === id);
  return (
    <div className="gtm-root" style={{ minHeight: 0, background: "transparent" }}>
      {draftOnly && <div className="gtm-msg">Student jeszcze nie opublikował kontenera: poniżej szkic z obszaru roboczego.</div>}
      {grade && (
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h2>Ocena</h2>
          </div>
          <div className="gtm-card__body">
            <GradeView grade={grade} maxPoints={maxPoints} />
          </div>
        </section>
      )}
      {doc.utm.length > 0 && (
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h2>Linki UTM</h2>
          </div>
          <div className="gtm-card__body">
            {doc.utm.map((l) => (
              <p key={l.id}>
                <strong>{l.id}</strong>: <code>{buildUtmUrl(l) || "(pusty)"}</code>
              </p>
            ))}
          </div>
        </section>
      )}
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Tagi ({c.tags.length})</h2>
        </div>
        <table className="gtm-table">
          <thead>
            <tr>
              <th>Nazwa</th>
              <th>Typ i konfiguracja</th>
              <th>Reguły</th>
              <th>Zgoda</th>
            </tr>
          </thead>
          <tbody>
            {c.tags.map((t) => (
              <tr key={t.id}>
                <td>
                  {t.name}
                  {t.paused && <span className="gtm-badge gtm-badge--warn">wstrzymany</span>}
                </td>
                <td className="gtm-small">
                  <strong>{TAG_DEFS[t.type].label}</strong>
                  {Object.entries(t.params).map(([k, v]) => {
                    const text = typeof v === "string" ? v : typeof v === "boolean" ? (v ? "tak" : "") : (v as ParamRow[]).map((r) => `${r.name}=${r.value}`).join("; ");
                    return text ? (
                      <div key={k} style={{ fontFamily: "var(--gtm-mono)", wordBreak: "break-all" }}>
                        {k}: {text}
                      </div>
                    ) : null;
                  })}
                </td>
                <td className="gtm-small">
                  {t.firing.map((id) => trig(id)?.name ?? "(usunięta)").join(", ") || "—"}
                  {t.blocking.length > 0 && <div>wyjątki: {t.blocking.map((id) => trig(id)?.name ?? "(usunięta)").join(", ")}</div>}
                </td>
                <td className="gtm-small">{t.consent.mode === "require" ? t.consent.types.join(", ") : TAG_DEFS[t.type].builtInConsent.length ? "wbudowana" : "brak"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Reguły ({c.triggers.length})</h2>
        </div>
        <table className="gtm-table">
          <tbody>
            {c.triggers.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td className="gtm-small">{TRIGGER_DEFS[t.type].label}</td>
                <td className="gtm-small">
                  {t.eventName && <code>{t.eventName}</code>} {t.fireOn === "some" ? t.conditions.map((x) => `${x.variable} ${OP_LABELS[x.op]} ${x.value}`).join(" i ") : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Zmienne ({c.variables.length})</h2>
        </div>
        <table className="gtm-table">
          <tbody>
            {c.variables.map((v) => (
              <tr key={v.id}>
                <td>{v.name}</td>
                <td className="gtm-small">{VARIABLE_DEFS[v.type].label}</td>
                <td className="gtm-small" style={{ fontFamily: "var(--gtm-mono)" }}>
                  {v.dlvName ?? v.value ?? v.urlComponent ?? v.input}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="gtm-card__body gtm-small gtm-muted">Zmienne wbudowane: {c.builtIns.join(", ")}</div>
      </section>
    </div>
  );
}
