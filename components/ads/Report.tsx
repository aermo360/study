"use client";

import { dec, num, pct, zl } from "@/lib/ads/format";
import { slideHref } from "@/lib/ads/labels";
import type { Grade } from "@/lib/ads/model";
import type { PolicyFinding } from "@/lib/ads/policy";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import type { SimResult } from "@/lib/ads/simulate";
import { Icon, InfoTip } from "./ui";

/** Dane ze sklepu klienta: prawdziwa sprzedaż (także ta, której piksel nie widzi) i zysk po marży. */
export function StoreReport({ sim, scenario }: { sim: SimResult; scenario: PublicScenario }) {
  const t = sim.campaign.total;
  const profit = t.revenue * scenario.brief.margin - t.spend;
  const blind = t.outcomes > 0.5 && t.tracked < t.outcomes * 0.5;
  return (
    <section className="ads-card ads-store">
      <h3>
        Dane od klienta (poza menedżerem reklam)
        <InfoTip>Tak wyglądałby raport ze sklepu albo kasy klienta: liczy prawdziwe zakupy, nawet jeśli piksel ich nie widział. Zysk = przychód × marża − wydatki na reklamę.</InfoTip>
      </h3>
      <dl className="ads-kpis">
        <div>
          <dt>{scenario.brief.outcome}</dt>
          <dd>{num(t.outcomes)}</dd>
        </div>
        <div>
          <dt>Przychód</dt>
          <dd>{zl(t.revenue)}</dd>
        </div>
        <div>
          <dt>Wydatki na reklamę</dt>
          <dd>{zl(t.spend)}</dd>
        </div>
        <div>
          <dt>Prawdziwy koszt wyniku</dt>
          <dd>{t.outcomes >= 1 ? zl(t.spend / t.outcomes) : "—"}</dd>
        </div>
        <div>
          <dt>ROAS (przychód / wydatki)</dt>
          <dd>{t.spend > 0 ? dec(t.revenue / t.spend) : "—"}</dd>
        </div>
        <div className={profit >= 0 ? "is-good" : "is-bad"}>
          <dt>Zysk po marży {pct(scenario.brief.margin, 0)}</dt>
          <dd>{zl(profit)}</dd>
        </div>
      </dl>
      {blind && <p className="ads-field__msg ads-field__msg--warn">Panel reklamowy pokazuje dużo mniej wyników niż klient: śledzenie (piksel albo cele konwersji) nie mierzy tego, na czym klient zarabia. System optymalizuje „na ślepo”.</p>}
    </section>
  );
}

/** Podział na dni (jak „Podział → Według czasu → Dzień”). */
export function DailyBreakdown({ sim }: { sim: SimResult }) {
  const rows = sim.campaign.days;
  const max = Math.max(...rows.map((r) => r.spend), 1);
  return (
    <section className="ads-card">
      <h3>Podział według dnia (cała kampania)</h3>
      <div className="ads-table-scroll">
        <table className="ads-table ads-table--compact">
          <thead>
            <tr>
              <th>Dzień</th>
              <th>Data</th>
              <th className="num">Wydana kwota</th>
              <th className="num">Wyświetlenia</th>
              <th className="num">Częstotliwość</th>
              <th className="num">CTR</th>
              <th className="num">Wyniki</th>
              <th className="num">Koszt na wynik</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day}>
                <td>{r.day}</td>
                <td>{r.date}</td>
                <td className="num">
                  <span className="ads-bar" style={{ width: `${(r.spend / max) * 60}px` }} /> {zl(r.spend)}
                </td>
                <td className="num">{num(r.impressions)}</td>
                <td className="num">{r.reach > 0 ? dec(r.frequency) : "—"}</td>
                <td className="num">{r.impressions > 0 ? pct(r.clicks / r.impressions) : "—"}</td>
                <td className="num">{num(r.results)}</td>
                <td className="num">{r.results >= 1 ? zl(r.spend / r.results) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Ocena z wyjaśnieniem każdej pozycji i odnośnikiem do slajdu. */
export function GradeView({ grade, publishes, maxPoints, title = "Ocena kampanii" }: { grade: Grade; publishes?: number; maxPoints: number; title?: string }) {
  return (
    <section className="ads-card ads-grade">
      <header className="ads-grade__head">
        <h3>{title}</h3>
        <div className="ads-grade__score">
          <strong>{grade.pct}%</strong>
          <span>
            {grade.points} / {maxPoints} pkt
            {publishes && publishes > 1 ? ` · publikacja nr ${publishes}` : ""}
          </span>
        </div>
      </header>
      <ul className="ads-grade__list">
        {grade.items.map((i) => (
          <li key={i.id} className={i.ok ? "is-ok" : "is-bad"}>
            <span className="ads-grade__icon">{i.ok ? <Icon name="check" size={15} /> : <Icon name="close" size={15} />}</span>
            <div>
              <div className="ads-grade__label">
                <strong>{i.label}</strong>
                <span>
                  {dec(i.earned, i.earned % 1 ? 1 : 0)}/{dec(i.max, i.max % 1 ? 1 : 0)}
                </span>
              </div>
              <p>{i.why}</p>
              {i.fix && <p className="ads-grade__fix">Jak poprawić: {i.fix}</p>}
              {i.slide && (
                <a className="ads-link" href={slideHref(i.slide)} target="_blank" rel="noreferrer">
                  Slajd z zajęć
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Uwagi z weryfikacji reklam (odrzucenia i ostrzeżenia). */
export function PolicyReport({ policy, names }: { policy: Record<string, PolicyFinding[]>; names: Record<string, string> }) {
  const entries = Object.entries(policy).filter(([, f]) => f.length > 0);
  if (entries.length === 0) return null;
  return (
    <section className="ads-card">
      <h3>Weryfikacja reklam</h3>
      <ul className="ads-review">
        {entries.flatMap(([id, findings]) =>
          findings.map((f) => (
            <li key={`${id}-${f.code}`} className={`ads-review__item ads-review__item--${f.level === "reject" ? "error" : "warning"}`}>
              <Icon name={f.level === "reject" ? "error" : "warn"} size={15} />
              <span>
                <strong>
                  {names[id] ?? id}: {f.level === "reject" ? "odrzucona" : "uwaga"}
                </strong>{" "}
                · {f.title}. {f.why}
              </span>
            </li>
          )),
        )}
      </ul>
    </section>
  );
}

export function BriefPanel({ scenario, onClose }: { scenario: PublicScenario; onClose: () => void }) {
  return (
    <aside className="ads-brief" aria-label="Brief klienta">
      <header>
        <h3>
          <Icon name="brief" /> Brief: {scenario.client.name}
        </h3>
        <button type="button" className="ads-iconbtn" aria-label="Zamknij brief" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <p className="ads-muted">
        {scenario.client.industry} · {scenario.client.about}
      </p>
      {scenario.brief.paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <dl className="ads-facts">
        {scenario.brief.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      {scenario.seedCount ? <p className="ads-brief__hint">Do znalezienia: {scenario.seedCount} błędów.</p> : null}
    </aside>
  );
}
