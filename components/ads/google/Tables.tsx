"use client";

import { useState, type ReactNode } from "react";
import { num, pct, zl } from "@/lib/ads/format";
import { formatKeyword, MATCH_LABEL, parseKeyword } from "@/lib/ads/keywords";
import type { Campaign } from "@/lib/ads/model";
import { adStrength, STRENGTH_LABEL } from "@/lib/ads/platforms/google";
import { LEVEL_LABEL, type KeywordRow, type Level, type TermRow } from "@/lib/ads/search";
import type { EntityResult, SimResult } from "@/lib/ads/simulate";
import { Icon, InfoTip, Toggle } from "../ui";
import { combination } from "./AdPreview";

export type View = "overview" | "campaigns" | "adgroups" | "ads" | "keywords" | "terms" | "negatives";

type M = { impressions: number; clicks: number; cost: number; conversions: number };

const fromEntity = (e: EntityResult | undefined): M | null => (e ? { impressions: e.total.impressions, clicks: e.total.clicks, cost: e.total.spend, conversions: e.total.tracked } : null);

/** Kolumny metryk jak w Google Ads: Wyśw., Interakcje, CTR, Śr. CPC, Koszt, Konwersje, Koszt/konw. */
function MetricHead() {
  return (
    <>
      <th className="num">Wyśw.</th>
      <th className="num">Kliknięcia</th>
      <th className="num">CTR</th>
      <th className="num">Śr. CPC</th>
      <th className="num">Koszt</th>
      <th className="num">Konwersje</th>
      <th className="num">Koszt/konw.</th>
    </>
  );
}

function MetricCells({ m }: { m: M | null }) {
  if (!m) return <td className="num" colSpan={7} style={{ color: "var(--ads-google-muted)" }}>Brak danych</td>;
  return (
    <>
      <td className="num">{num(m.impressions)}</td>
      <td className="num">{num(m.clicks)}</td>
      <td className="num">{m.impressions > 0 ? pct(m.clicks / m.impressions) : "—"}</td>
      <td className="num">{m.clicks >= 0.5 ? zl(m.cost / m.clicks) : "—"}</td>
      <td className="num">{zl(m.cost)}</td>
      <td className="num">{m.conversions.toLocaleString("pl-PL", { maximumFractionDigits: 1, minimumFractionDigits: m.conversions > 0 && m.conversions < 10 ? 1 : 0 })}</td>
      <td className="num">{m.conversions >= 0.5 ? zl(m.cost / m.conversions) : "—"}</td>
    </>
  );
}

function Status({ on, draftOnly, entity }: { on: boolean; draftOnly: boolean; entity?: EntityResult }) {
  if (draftOnly) return <span className="gg-status gg-status--draft">Wersja robocza</span>;
  if (!on) return <span className="gg-status gg-status--off">Wstrzymana</span>;
  if (entity && entity.total.impressions < 1) return <span className="gg-status gg-status--warn">Nie wyświetla się</span>;
  return <span className="gg-status">Kwalifikuje się</span>;
}

function Wrap({ title, toolbar, children }: { title?: string; toolbar?: ReactNode; children: ReactNode }) {
  return (
    <div className="gg-tablecard">
      {(title || toolbar) && (
        <div className="gg-toolbar">
          {title && <strong style={{ fontWeight: 500 }}>{title}</strong>}
          <span className="ads-toolbar__spacer" />
          {toolbar}
        </div>
      )}
      <div className="ads-table-scroll">{children}</div>
    </div>
  );
}

export function CampaignsTable({ c, sim, draftOnly, onEdit, onCreate }: { c: Campaign | null; sim: SimResult | null; draftOnly: boolean; onEdit?: () => void; onCreate?: () => void }) {
  const share = sim?.search?.share;
  return (
    <Wrap
      toolbar={
        onCreate && (
          <button type="button" className="gg-btn gg-btn--primary gg-btn--pill" onClick={onCreate}>
            <Icon name="plus" size={16} /> Nowa kampania
          </button>
        )
      }
    >
      <table className="gg-table">
        <thead>
          <tr>
            <th />
            <th>Kampania</th>
            <th className="num">Budżet</th>
            <th>Stan</th>
            <th>Typ kampanii</th>
            <th>Strategia ustalania stawek</th>
            <MetricHead />
            <th className="num">
              Udział w wyśw. w sieci wyszuk. <InfoTip>Jaką część wyszukiwań, przy których reklama mogła się wyświetlić, faktycznie zdobyła. Reszta to udział utracony z powodu rankingu (stawka × Wynik jakości) albo budżetu.</InfoTip>
            </th>
          </tr>
        </thead>
        <tbody>
          {!c ? (
            <tr>
              <td colSpan={14} className="gg-table__empty">
                Nie masz jeszcze kampanii. Kliknij „Nowa kampania” albo „Utwórz” po lewej.
              </td>
            </tr>
          ) : (
            <tr className={c.on ? "" : "is-off"}>
              <td>
                <Toggle on={c.on} onChange={() => {}} disabled label="Stan kampanii" />
              </td>
              <td className="gg-table__name">
                {onEdit ? (
                  <button type="button" className="gg-link" onClick={onEdit}>
                    {c.name || "Kampania bez nazwy"}
                  </button>
                ) : (
                  c.name
                )}
              </td>
              <td className="num">{c.budget?.amount ? `${zl(c.budget.amount)}/dzień` : "—"}</td>
              <td>
                <Status on={c.on} draftOnly={draftOnly} entity={sim?.campaign} />
              </td>
              <td>Sieć wyszukiwania</td>
              <td>{c.google ? { conversions: "Maks. liczba konwersji", conversion_value: "Maks. wartość konwersji", clicks: "Maks. liczba kliknięć", impression_share: "Docelowy udział w wyświetleniach" }[c.google.focus] : "—"}</td>
              <MetricCells m={draftOnly ? null : fromEntity(sim?.campaign)} />
              <td className="num">{draftOnly || !share ? "—" : share.won < 0.1 ? "< 10%" : pct(share.won, 0)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </Wrap>
  );
}

export function AdGroupsTable({ c, sim, draftOnly, onEdit }: { c: Campaign; sim: SimResult | null; draftOnly: boolean; onEdit?: () => void }) {
  return (
    <Wrap>
      <table className="gg-table">
        <thead>
          <tr>
            <th>Grupa reklam</th>
            <th>Stan</th>
            <th className="num">Słowa kluczowe</th>
            <th className="num">Domyślna maks. CPC</th>
            <MetricHead />
          </tr>
        </thead>
        <tbody>
          {c.adSets.map((s) => (
            <tr key={s.id} className={s.on ? "" : "is-off"}>
              <td className="gg-table__name">
                {onEdit ? (
                  <button type="button" className="gg-link" onClick={onEdit}>
                    {s.name}
                  </button>
                ) : (
                  s.name
                )}
              </td>
              <td>
                <Status on={s.on} draftOnly={draftOnly} entity={sim?.adSets.find((x) => x.id === s.id)} />
              </td>
              <td className="num">{(s.keywords ?? []).length}</td>
              <td className="num">{s.bidAmount ? zl(s.bidAmount) : "—"}</td>
              <MetricCells m={draftOnly ? null : fromEntity(sim?.adSets.find((x) => x.id === s.id))} />
            </tr>
          ))}
        </tbody>
      </table>
    </Wrap>
  );
}

export function AdsTable({ c, sim, draftOnly, business }: { c: Campaign; sim: SimResult | null; draftOnly: boolean; business: string }) {
  return (
    <Wrap>
      <table className="gg-table">
        <thead>
          <tr>
            <th>Reklama</th>
            <th>Grupa reklam</th>
            <th>Stan</th>
            <th>Siła reklamy</th>
            <MetricHead />
          </tr>
        </thead>
        <tbody>
          {c.adSets.flatMap((s) =>
            s.ads.map((a) => {
              const comb = a.rsa ? combination(a.rsa, 0, 3, 2) : { heads: [], descs: [] };
              let host = "";
              try {
                host = new URL(a.url).hostname;
              } catch {
                host = a.url;
              }
              return (
                <tr key={a.id} className={a.on && s.on ? "" : "is-off"}>
                  <td style={{ minWidth: 300, maxWidth: 420 }}>
                    <div className="gg-help">Sponsorowane · {business}</div>
                    <div style={{ color: "var(--ads-google-serp-link)", fontSize: 15 }}>{comb.heads.join(" | ") || "—"}</div>
                    <div className="gg-help">{host}</div>
                    <div style={{ fontSize: 13 }}>{comb.descs.join(" ")}</div>
                  </td>
                  <td>{s.name}</td>
                  <td>
                    <Status on={a.on && s.on} draftOnly={draftOnly} entity={sim?.ads.find((x) => x.id === a.id)} />
                  </td>
                  <td>{STRENGTH_LABEL[adStrength(a.rsa, s.keywords ?? []).level]}</td>
                  <MetricCells m={draftOnly ? null : fromEntity(sim?.ads.find((x) => x.id === a.id))} />
                </tr>
              );
            }),
          )}
        </tbody>
      </table>
    </Wrap>
  );
}

const lvl = (l: Level) => <span className={`gg-level--${l}`}>{LEVEL_LABEL[l]}</span>;

/** Wynik jakości w komórce tabeli z dymkiem: oczekiwany CTR, trafność reklamy, jakość strony docelowej. */
function QsCell({ k }: { k: KeywordRow }) {
  const cls = k.qs <= 4 ? "gg-qs--low" : k.qs <= 6 ? "gg-qs--mid" : "gg-qs--high";
  return (
    <span className={`gg-qs ${cls}`}>
      <b>{k.qs}/10</b>
      <InfoTip label="Składowe Wyniku jakości">
        <span className="gg-qsbox">
          <strong>Wynik jakości: {k.qs}/10</strong>
          <span>
            Oczekiwany CTR: {lvl(k.ctr)}
          </span>
          <span>
            Trafność reklamy: {lvl(k.relevance)}
          </span>
          <span>
            Jakość strony docelowej: {lvl(k.landing)}
          </span>
          <small>Oczekiwany CTR spada, gdy słowo łapie wiele niepowiązanych zapytań. Trafność rośnie, gdy słowo jest w nagłówkach. Strona docelowa ma odpowiadać na zapytanie.</small>
        </span>
      </InfoTip>
    </span>
  );
}

export function KeywordsTable({ c, sim, draftOnly }: { c: Campaign; sim: SimResult | null; draftOnly: boolean }) {
  const rows = sim?.search?.keywords ?? [];
  const list = c.adSets.flatMap((s) => (s.keywords ?? []).map((raw) => ({ s, raw, row: rows.find((r) => r.adSetId === s.id && r.raw === raw) })));
  return (
    <Wrap title="Słowa kluczowe do wyszukiwania">
      <table className="gg-table">
        <thead>
          <tr>
            <th>Słowo kluczowe</th>
            <th>Typ dopasowania</th>
            <th>Grupa reklam</th>
            <th>Stan</th>
            <th className="num">
              Wynik jakości <InfoTip>Ocena 1–10 z trzech składowych (najedź na wynik w wierszu). Ranking reklamy = stawka × Wynik jakości, więc wyższy wynik to lepsza pozycja i niższy koszt kliknięcia.</InfoTip>
            </th>
            <MetricHead />
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <tr>
              <td colSpan={12} className="gg-table__empty">
                Brak słów kluczowych.
              </td>
            </tr>
          )}
          {list.map(({ s, raw, row }) => {
            const k = parseKeyword(raw);
            return (
              <tr key={`${s.id}-${raw}`} className={s.on ? "" : "is-off"}>
                <td className="gg-table__name">{raw}</td>
                <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
                <td>{s.name}</td>
                <td>{draftOnly ? <span className="gg-status gg-status--draft">Wersja robocza</span> : row && row.qs <= 3 ? <span className="gg-status gg-status--warn">Rzadko wyświetlane (niski Wynik jakości)</span> : <Status on={s.on} draftOnly={false} />}</td>
                <td className="num">{row ? <QsCell k={row} /> : "—"}</td>
                <MetricCells m={draftOnly || !row ? null : { impressions: row.impressions, clicks: row.clicks, cost: row.cost, conversions: row.conversions }} />
              </tr>
            );
          })}
        </tbody>
      </table>
    </Wrap>
  );
}

/**
 * Raport wyszukiwanych haseł: prawdziwe zapytania, przy których wyświetliła się reklama, z akcjami
 * „Dodaj jako słowo kluczowe” i „Dodaj jako wykluczające słowo kluczowe”.
 */
export function TermsTable({ c, sim, onAddKeyword, onAddNegative, note }: { c: Campaign; sim: SimResult | null; onAddKeyword?: (text: string, adSetId: string) => void; onAddNegative?: (text: string) => void; note?: ReactNode }) {
  const rows: TermRow[] = sim?.search?.terms ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  const [match, setMatch] = useState<"exact" | "phrase" | "broad">("exact");
  const [group, setGroup] = useState(c.adSets[0]?.id ?? "");
  const total = rows.reduce((a, r) => ({ impressions: a.impressions + r.impressions, clicks: a.clicks + r.clicks, cost: a.cost + r.cost, conversions: a.conversions + r.conversions }), { impressions: 0, clicks: 0, cost: 0, conversions: 0 });
  const toggle = (t: string) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  return (
    <Wrap title="Wyszukiwane hasła">
      {picked.length > 0 && (onAddKeyword || onAddNegative) && (
        <div className="gg-actionbar">
          <span>Wybrano: {picked.length}</span>
          <select className="gg-select" aria-label="Typ dopasowania" value={match} onChange={(e) => setMatch(e.target.value as typeof match)}>
            <option value="exact">{MATCH_LABEL.exact}</option>
            <option value="phrase">{MATCH_LABEL.phrase}</option>
            <option value="broad">{MATCH_LABEL.broad}</option>
          </select>
          {onAddKeyword && (
            <>
              <select className="gg-select" aria-label="Grupa reklam" value={group} onChange={(e) => setGroup(e.target.value)}>
                {c.adSets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button type="button" className="gg-btn gg-btn--small" onClick={() => (picked.forEach((t) => onAddKeyword(formatKeyword({ text: t, match }), group)), setPicked([]))}>
                <Icon name="plus" size={14} /> Dodaj jako słowo kluczowe
              </button>
            </>
          )}
          {onAddNegative && (
            <button type="button" className="gg-btn gg-btn--small" onClick={() => (picked.forEach((t) => onAddNegative(formatKeyword({ text: t, match }))), setPicked([]))}>
              <Icon name="close" size={14} /> Dodaj jako wykluczające słowo kluczowe
            </button>
          )}
        </div>
      )}
      {note && <div className="gg-note" style={{ margin: 12 }}>{note}</div>}
      <table className="gg-table">
        <thead>
          <tr>
            <th />
            <th>Wyszukiwane hasło</th>
            <th>Typ dopasowania</th>
            <th>Stan dodania/wykluczenia</th>
            <th>Słowo kluczowe</th>
            <th>Grupa reklam</th>
            <MetricHead />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={13} className="gg-table__empty">
                Brak danych: raport pojawi się po opublikowaniu kampanii.
              </td>
            </tr>
          )}
          {rows.map((r) => {
            const k = r.raw ? parseKeyword(r.raw) : null;
            return (
              <tr key={r.text}>
                <td>
                  <input type="checkbox" aria-label={`Zaznacz: ${r.text}`} checked={picked.includes(r.text)} onChange={() => toggle(r.text)} disabled={!onAddKeyword && !onAddNegative} />
                </td>
                <td className="gg-table__name">{r.text}</td>
                <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
                <td>{r.status === "added" ? <span className="gg-term-added">Dodano</span> : r.status === "excluded" ? <span className="gg-term-excluded">Wykluczono</span> : "Brak"}</td>
                <td>{r.raw ?? "—"}</td>
                <td>{c.adSets.find((s) => s.id === r.adSetId)?.name ?? "—"}</td>
                <MetricCells m={r} />
              </tr>
            );
          })}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr>
              <td />
              <td colSpan={5}>Razem: wyszukiwane hasła</td>
              <MetricCells m={total} />
            </tr>
          </tfoot>
        )}
      </table>
    </Wrap>
  );
}

export function NegativesTable({ c, onRemove }: { c: Campaign; onRemove?: (raw: string) => void }) {
  const list = c.google?.negatives ?? [];
  return (
    <Wrap title="Wykluczające słowa kluczowe (kampania)">
      <table className="gg-table">
        <thead>
          <tr>
            <th>Wykluczające słowo kluczowe</th>
            <th>Typ dopasowania</th>
            <th>Poziom</th>
            {onRemove && <th />}
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <tr>
              <td colSpan={4} className="gg-table__empty">
                Brak wykluczających słów kluczowych.
              </td>
            </tr>
          )}
          {list.map((raw) => {
            const k = parseKeyword(raw);
            return (
              <tr key={raw}>
                <td className="gg-table__name">{raw}</td>
                <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
                <td>Kampania</td>
                {onRemove && (
                  <td>
                    <button type="button" className="ads-iconbtn" aria-label={`Usuń ${raw}`} onClick={() => onRemove(raw)}>
                      <Icon name="trash" size={14} />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Wrap>
  );
}

/** Udział w wyświetleniach: wygrany, utracony z powodu rankingu i z powodu budżetu. */
export function ShareCards({ sim }: { sim: SimResult }) {
  const s = sim.search?.share;
  if (!s) return null;
  const d = sim.search?.display;
  return (
    <>
      <dl className="gg-share">
        <div>
          <dt>Udział w wyświetleniach w sieci wyszukiwania</dt>
          <dd>{s.won < 0.1 ? "< 10%" : pct(s.won, 0)}</dd>
          <div className="gg-sharebar" aria-hidden>
            <span style={{ width: `${s.won * 100}%` }} />
            <span style={{ width: `${s.lostRank * 100}%` }} />
            <span style={{ width: `${s.lostBudget * 100}%` }} />
          </div>
        </div>
        <div>
          <dt>
            Utracony udział (ranking) <InfoTip>Wyszukiwania, przy których reklama przegrała aukcję: za niska stawka albo za niski Wynik jakości.</InfoTip>
          </dt>
          <dd style={{ color: "#b06000" }}>{pct(s.lostRank, 0)}</dd>
        </div>
        <div>
          <dt>
            Utracony udział (budżet) <InfoTip>Wyszukiwania, przy których reklama mogła wygrać, ale budżet dzienny już się skończył.</InfoTip>
          </dt>
          <dd style={{ color: "var(--ads-google-red)" }}>{pct(s.lostBudget, 0)}</dd>
        </div>
      </dl>
      {d && d.cost > 0 && (
        <div className="gg-note gg-note--warn">
          <Icon name="warn" size={18} />
          <span>
            Sieć reklamowa: {num(d.impressions)} wyświetleń banerów, {num(d.clicks)} kliknięć za {zl(d.cost)}, konwersje: {d.conversions.toLocaleString("pl-PL", { maximumFractionDigits: 1 })}. To budżet, który nie poszedł na wyszukiwania.
          </span>
        </div>
      )}
    </>
  );
}
