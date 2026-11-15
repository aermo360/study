"use client";

import { dec, num, pct, zl } from "@/lib/ads/format";
import { slideHref } from "@/lib/ads/labels";
import type { Grade } from "@/lib/ads/model";
import type { PolicyFinding } from "@/lib/ads/policy";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import type { SimResult } from "@/lib/ads/simulate";
import { useFmt, useTx } from "./i18n";
import { Icon, InfoTip } from "./ui";

/** Dane ze sklepu klienta: prawdziwa sprzedaż (także ta, której piksel nie widzi) i zysk po marży. */
export function StoreReport({ sim, scenario }: { sim: SimResult; scenario: PublicScenario }) {
  const t = useTx();
  const tot = sim.campaign.total;
  const profit = tot.revenue * scenario.brief.margin - tot.spend;
  const blind = tot.outcomes > 0.5 && tot.tracked < tot.outcomes * 0.5;
  return (
    <section className="ads-card ads-store">
      <h3>
        {t("Dane od klienta (poza menedżerem reklam)")}
        <InfoTip>{t("Tak wyglądałby raport ze sklepu albo kasy klienta: liczy prawdziwe zakupy, nawet jeśli piksel ich nie widział. Zysk = przychód × marża − wydatki na reklamę.")}</InfoTip>
      </h3>
      <dl className="ads-kpis">
        <div>
          <dt>{scenario.brief.outcome}</dt>
          <dd>{num(tot.outcomes)}</dd>
        </div>
        <div>
          <dt>{t("Przychód")}</dt>
          <dd>{zl(tot.revenue)}</dd>
        </div>
        <div>
          <dt>{t("Wydatki na reklamę")}</dt>
          <dd>{zl(tot.spend)}</dd>
        </div>
        <div>
          <dt>{t("Prawdziwy koszt wyniku")}</dt>
          <dd>{tot.outcomes >= 1 ? zl(tot.spend / tot.outcomes) : "—"}</dd>
        </div>
        <div>
          <dt>{t("ROAS (przychód / wydatki)")}</dt>
          <dd>{tot.spend > 0 ? dec(tot.revenue / tot.spend) : "—"}</dd>
        </div>
        <div className={profit >= 0 ? "is-good" : "is-bad"}>
          <dt>{t("Zysk po marży {margin}", { margin: pct(scenario.brief.margin, 0) })}</dt>
          <dd>{zl(profit)}</dd>
        </div>
      </dl>
      {blind && <p className="ads-field__msg ads-field__msg--warn">{t("Panel reklamowy pokazuje dużo mniej wyników niż klient: śledzenie (piksel albo cele konwersji) nie mierzy tego, na czym klient zarabia. System optymalizuje „na ślepo”.")}</p>}
    </section>
  );
}

/** Podział na dni (jak „Podział → Według czasu → Dzień”). */
export function DailyBreakdown({ sim }: { sim: SimResult }) {
  const t = useTx();
  const rows = sim.campaign.days;
  const max = Math.max(...rows.map((r) => r.spend), 1);
  return (
    <section className="ads-card">
      <h3>{t("Podział według dnia (cała kampania)")}</h3>
      <div className="ads-table-scroll">
        <table className="ads-table ads-table--compact">
          <thead>
            <tr>
              <th>{t("Dzień")}</th>
              <th>{t("Data")}</th>
              <th className="num">{t("Wydana kwota")}</th>
              <th className="num">{t("Wyświetlenia")}</th>
              <th className="num">{t("Częstotliwość")}</th>
              <th className="num">CTR</th>
              <th className="num">{t("Wyniki")}</th>
              <th className="num">{t("Koszt na wynik")}</th>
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
export function GradeView({ grade, publishes, maxPoints, title }: { grade: Grade; publishes?: number; maxPoints: number; title?: string }) {
  const t = useTx();
  return (
    <section className="ads-card ads-grade">
      <header className="ads-grade__head">
        <h3>{title ?? t("Ocena kampanii")}</h3>
        <div className="ads-grade__score">
          <strong>{grade.pct}%</strong>
          <span>
            {t("{points} / {max} pkt", { points: grade.points, max: maxPoints })}
            {publishes && publishes > 1 ? ` · ${t("publikacja nr {n}", { n: publishes })}` : ""}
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
              {i.fix && <p className="ads-grade__fix">{t("Jak poprawić:")} {i.fix}</p>}
              {i.slide && (
                <a className="ads-link" href={slideHref(i.slide)} target="_blank" rel="noreferrer">
                  {t("Slajd z zajęć")}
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
  const t = useTx();
  const entries = Object.entries(policy).filter(([, f]) => f.length > 0);
  if (entries.length === 0) return null;
  return (
    <section className="ads-card">
      <h3>{t("Weryfikacja reklam")}</h3>
      <ul className="ads-review">
        {entries.flatMap(([id, findings]) =>
          findings.map((f) => (
            <li key={`${id}-${f.code}`} className={`ads-review__item ads-review__item--${f.level === "reject" ? "error" : "warning"}`}>
              <Icon name={f.level === "reject" ? "error" : "warn"} size={15} />
              <span>
                <strong>
                  {names[id] ?? id}: {f.level === "reject" ? t("odrzucona") : t("uwaga")}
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
  const t = useTx();
  const fmt = useFmt();
  return (
    <aside className="ads-brief" aria-label={t("Brief klienta")}>
      <header>
        <h3>
          <Icon name="brief" /> {t("Brief: {client}", { client: scenario.client.name })}
        </h3>
        <button type="button" className="ads-iconbtn" aria-label={t("Zamknij brief")} onClick={onClose}>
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
      {scenario.seedCount ? <p className="ads-brief__hint">{fmt.plural(scenario.seedCount, "Do znalezienia: {n} błąd.", "Do znalezienia: {n} błędy.", "Do znalezienia: {n} błędów.")}</p> : null}
    </aside>
  );
}
