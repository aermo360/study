"use client";

import { useState, type ReactNode } from "react";
import { num, pct, zl } from "@/lib/ads/format";
import { formatKeyword, MATCH_LABEL, parseKeyword, parseKeywordList } from "@/lib/ads/keywords";
import type { Campaign } from "@/lib/ads/model";
import { adStrength, STRENGTH_LABEL } from "@/lib/ads/platforms/google";
import { LEVEL_LABEL, type KeywordRow, type Level, type TermRow } from "@/lib/ads/search";
import type { EntityResult, SimResult } from "@/lib/ads/simulate";
import { Icon, InfoTip, Toggle } from "../ui";
import { combination } from "./AdPreview";

export type View = "overview" | "campaigns" | "adgroups" | "ads" | "keywords" | "terms" | "negatives";

/** Zakres dni symulacji w tabelach kampanii, grup i reklam: null = cały okres, inaczej [od, do] włącznie. */
export type DayRange = [number, number] | null;

/** Przełącznik stanu w wierszu tabeli: `on` zwraca stan w wersji roboczej (undefined = tego elementu już w niej nie ma). */
export type Switch = { on: (id: string) => boolean | undefined; set: (id: string, on: boolean) => void };

type M = { impressions: number; clicks: number; cost: number; conversions: number };

const ZERO: M = { impressions: 0, clicks: 0, cost: 0, conversions: 0 };

function fromEntity(e: EntityResult | undefined, range: DayRange = null): M | null {
  if (!e) return null;
  if (!range) return { impressions: e.total.impressions, clicks: e.total.clicks, cost: e.total.spend, conversions: e.total.tracked };
  return e.days.filter((d) => d.day >= range[0] && d.day <= range[1]).reduce((a, d) => ({ impressions: a.impressions + d.impressions, clicks: a.clicks + d.clicks, cost: a.cost + d.spend, conversions: a.conversions + d.tracked }), ZERO);
}

// ── Sortowanie i filtr ─────────────────────────────────────────────────────────

type Sort = { key: string; desc: boolean } | null;
type Sorter = { sort: Sort; onSort: (key: string, numeric: boolean) => void };
type Filter = { q: string; setQ: (q: string) => void; shown: number; total: number };

const METRICS = [
  ["impressions", "Wyśw."],
  ["clicks", "Kliknięcia"],
  ["ctr", "CTR"],
  ["cpc", "Śr. CPC"],
  ["cost", "Koszt"],
  ["conversions", "Konwersje"],
  ["cpa", "Koszt/konw."],
] as const;

/** Wartość kolumny metryki do sortowania (null = „—”, zawsze na końcu). */
function metric(m: M | null, key: string): number | null {
  if (!m) return null;
  if (key === "ctr") return m.impressions > 0 ? m.clicks / m.impressions : null;
  if (key === "cpc") return m.clicks >= 0.5 ? m.cost / m.clicks : null;
  if (key === "cpa") return m.conversions >= 0.5 ? m.cost / m.conversions : null;
  return key in m ? m[key as keyof M] : null;
}

/** Wiersze tabeli z sortowaniem po kliknięciu w nagłówek i polem „Filtruj” (jak w panelu Google). */
function useRows<T>(rows: T[], value: (r: T, key: string) => number | string | null, text: (r: T) => string) {
  const [sort, setSort] = useState<Sort>(null);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const filtered = needle ? rows.filter((r) => text(r).toLowerCase().includes(needle)) : rows;
  const sorted = !sort
    ? filtered
    : [...filtered].sort((a, b) => {
        const x = value(a, sort.key);
        const y = value(b, sort.key);
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pl");
        return sort.desc ? -d : d;
      });
  // Liczby najpierw malejąco, teksty rosnąco; trzecie kliknięcie wyłącza sortowanie.
  const onSort = (key: string, numeric: boolean) => setSort((s) => (s?.key !== key ? { key, desc: numeric } : s.desc === numeric ? { key, desc: !numeric } : null));
  return { rows: sorted, sorter: { sort, onSort } as Sorter, filter: { q, setQ, shown: sorted.length, total: rows.length } as Filter };
}

function Th({ k, label, t, numeric, tip }: { k: string; label: string; t?: Sorter; numeric?: boolean; tip?: ReactNode }) {
  if (!t) {
    return (
      <th className={numeric ? "num" : undefined}>
        {label} {tip}
      </th>
    );
  }
  const on = t.sort?.key === k;
  return (
    <th className={numeric ? "num" : undefined} aria-sort={on ? (t.sort!.desc ? "descending" : "ascending") : undefined}>
      <button type="button" className={`gg-sort${on ? " is-on" : ""}`} onClick={() => t.onSort(k, !!numeric)} title={`Sortuj według: ${label}`}>
        {label}
        <span className="gg-sort__arrow" aria-hidden>
          {on ? (t.sort!.desc ? "↓" : "↑") : "↕"}
        </span>
      </button>
      {tip}
    </th>
  );
}

/** Kolumny metryk jak w Google Ads: Wyśw., Interakcje, CTR, Śr. CPC, Koszt, Konwersje, Koszt/konw. */
function MetricHead({ t }: { t?: Sorter }) {
  return (
    <>
      {METRICS.map(([k, label]) => (
        <Th key={k} k={k} label={label} t={t} numeric />
      ))}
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

/** Przełącznik włącz/wstrzymaj w wierszu; bez `sw` (rundy, panel prowadzącego) komórka zostaje pusta. */
function OnOff({ id, name, sw }: { id: string; name: string; sw?: Switch }) {
  const on = sw?.on(id);
  return <td>{on !== undefined && <Toggle on={on} onChange={(v) => sw!.set(id, v)} label={`Włącz albo wstrzymaj: ${name}`} />}</td>;
}

function Wrap({ title, toolbar, filter, children }: { title?: string; toolbar?: ReactNode; filter?: Filter; children: ReactNode }) {
  return (
    <div className="gg-tablecard">
      {(title || toolbar || filter) && (
        <div className="gg-toolbar">
          {title && <strong style={{ fontWeight: 500 }}>{title}</strong>}
          <span className="ads-toolbar__spacer" />
          {filter && filter.total > 0 && (
            <label className="gg-filter">
              <Icon name="search" size={16} />
              <input type="search" placeholder="Filtruj wiersze" aria-label="Filtruj wiersze tabeli" value={filter.q} onChange={(e) => filter.setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && filter.setQ("")} />
              {filter.q && (
                <small>
                  {filter.shown} z {filter.total}
                </small>
              )}
            </label>
          )}
          {toolbar}
        </div>
      )}
      <div className="ads-table-scroll">{children}</div>
    </div>
  );
}

function NoMatch({ cols, filter }: { cols: number; filter: Filter }) {
  if (filter.total === 0 || filter.shown > 0) return null;
  return (
    <tr>
      <td colSpan={cols} className="gg-table__empty">
        Żaden wiersz nie pasuje do filtra „{filter.q}”.{" "}
        <button type="button" className="gg-link" onClick={() => filter.setQ("")}>
          Wyczyść filtr
        </button>
      </td>
    </tr>
  );
}

const STRATEGY: Record<string, string> = { conversions: "Maks. liczba konwersji", conversion_value: "Maks. wartość konwersji", clicks: "Maks. liczba kliknięć", impression_share: "Docelowy udział w wyświetleniach" };

export function CampaignsTable({ c, sim, draftOnly, onEdit, onCreate, range = null, sw }: { c: Campaign | null; sim: SimResult | null; draftOnly: boolean; onEdit?: () => void; onCreate?: () => void; range?: DayRange; sw?: Switch }) {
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
              Udział w wyśw. w sieci wyszuk. <InfoTip>Jaką część wyszukiwań, przy których reklama mogła się wyświetlić, faktycznie zdobyła. Reszta to udział utracony z powodu rankingu (stawka × Wynik jakości) albo budżetu. Liczony zawsze za cały okres.</InfoTip>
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
              <OnOff id={c.id} name={c.name || "kampania"} sw={sw} />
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
              <td>{c.google ? STRATEGY[c.google.focus] : "—"}</td>
              <MetricCells m={draftOnly ? null : fromEntity(sim?.campaign, range)} />
              <td className="num">{draftOnly || !share ? "—" : share.won < 0.1 ? "< 10%" : pct(share.won, 0)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </Wrap>
  );
}

export function AdGroupsTable({ c, sim, draftOnly, onEdit, range = null, sw }: { c: Campaign; sim: SimResult | null; draftOnly: boolean; onEdit?: (adSetId: string) => void; range?: DayRange; sw?: Switch }) {
  const mOf = (id: string) => (draftOnly ? null : fromEntity(sim?.adSets.find((x) => x.id === id), range));
  const { rows, sorter, filter } = useRows(
    c.adSets,
    (s, k) => (k === "name" ? s.name : k === "kw" ? (s.keywords ?? []).length : k === "bid" ? s.bidAmount : metric(mOf(s.id), k)),
    (s) => s.name,
  );
  return (
    <Wrap filter={filter}>
      <table className="gg-table">
        <thead>
          <tr>
            <th />
            <Th k="name" label="Grupa reklam" t={sorter} />
            <th>Stan</th>
            <Th k="kw" label="Słowa kluczowe" t={sorter} numeric />
            <Th k="bid" label="Domyślna maks. CPC" t={sorter} numeric />
            <MetricHead t={sorter} />
          </tr>
        </thead>
        <tbody>
          <NoMatch cols={12} filter={filter} />
          {rows.map((s) => (
            <tr key={s.id} className={s.on ? "" : "is-off"}>
              <OnOff id={s.id} name={s.name} sw={sw} />
              <td className="gg-table__name">
                {onEdit ? (
                  <button type="button" className="gg-link" onClick={() => onEdit(s.id)}>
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
              <MetricCells m={mOf(s.id)} />
            </tr>
          ))}
        </tbody>
      </table>
    </Wrap>
  );
}

export function AdsTable({ c, sim, draftOnly, business, onEdit, range = null, sw }: { c: Campaign; sim: SimResult | null; draftOnly: boolean; business: string; onEdit?: (adSetId: string, adId: string) => void; range?: DayRange; sw?: Switch }) {
  const all = c.adSets.flatMap((s) => s.ads.map((a, i) => ({ s, a, i, comb: a.rsa ? combination(a.rsa, 0, 3, 2) : { heads: [], descs: [] }, strength: adStrength(a.rsa, s.keywords ?? []) })));
  const mOf = (id: string) => (draftOnly ? null : fromEntity(sim?.ads.find((x) => x.id === id), range));
  const ORDER = ["incomplete", "poor", "average", "good", "excellent"];
  const { rows, sorter, filter } = useRows(
    all,
    (r, k) => (k === "group" ? r.s.name : k === "strength" ? ORDER.indexOf(r.strength.level) : metric(mOf(r.a.id), k)),
    (r) => `${r.s.name} ${r.comb.heads.join(" ")} ${r.comb.descs.join(" ")}`,
  );
  return (
    <Wrap filter={filter}>
      <table className="gg-table">
        <thead>
          <tr>
            <th />
            <th>Reklama</th>
            <Th k="group" label="Grupa reklam" t={sorter} />
            <th>Stan</th>
            <Th k="strength" label="Siła reklamy" t={sorter} numeric />
            <MetricHead t={sorter} />
          </tr>
        </thead>
        <tbody>
          <NoMatch cols={12} filter={filter} />
          {rows.map(({ s, a, i, comb, strength }) => {
            let host = "";
            try {
              host = new URL(a.url).hostname;
            } catch {
              host = a.url;
            }
            return (
              <tr key={a.id} className={a.on && s.on ? "" : "is-off"}>
                <OnOff id={a.id} name={`${s.name}, reklama ${i + 1}`} sw={sw} />
                <td style={{ minWidth: 300, maxWidth: 420 }}>
                  <div className="gg-help">Sponsorowane · {business}</div>
                  <div style={{ color: "var(--ads-google-serp-link)", fontSize: 15 }}>{comb.heads.join(" | ") || "—"}</div>
                  <div className="gg-help">{host}</div>
                  <div style={{ fontSize: 13 }}>{comb.descs.join(" ")}</div>
                  {onEdit && (
                    <button type="button" className="gg-link gg-link--small" onClick={() => onEdit(s.id, a.id)}>
                      <Icon name="pencil" size={13} /> Edytuj reklamę
                    </button>
                  )}
                </td>
                <td>{s.name}</td>
                <td>
                  <Status on={a.on && s.on} draftOnly={draftOnly} entity={sim?.ads.find((x) => x.id === a.id)} />
                </td>
                <td>{STRENGTH_LABEL[strength.level]}</td>
                <MetricCells m={mOf(a.id)} />
              </tr>
            );
          })}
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
          <span>Oczekiwany CTR: {lvl(k.ctr)}</span>
          <span>Trafność reklamy: {lvl(k.relevance)}</span>
          <span>Jakość strony docelowej: {lvl(k.landing)}</span>
          <small>Oczekiwany CTR spada, gdy słowo łapie wiele niepowiązanych zapytań. Trafność rośnie, gdy słowo jest w nagłówkach. Strona docelowa ma odpowiadać na zapytanie.</small>
        </span>
      </InfoTip>
    </span>
  );
}

/** Uwaga pod tabelami słów i haseł, gdy w nagłówku wybrano jeden dzień: te raporty są zawsze za cały okres. */
function RangeNote({ range }: { range: DayRange }) {
  if (!range) return null;
  return (
    <div className="gg-note" style={{ margin: 12 }}>
      <Icon name="calendar" size={18} />
      <span>Ten raport w symulatorze pokazuje zawsze cały okres kampanii. Zakres dat z nagłówka zmienia tabele kampanii, grup reklam i reklam.</span>
    </div>
  );
}

export function KeywordsTable({ c, sim, draftOnly, onEdit, range = null }: { c: Campaign; sim: SimResult | null; draftOnly: boolean; onEdit?: (adSetId: string) => void; range?: DayRange }) {
  const report = sim?.search?.keywords ?? [];
  const all = c.adSets.flatMap((s) => (s.keywords ?? []).map((raw) => ({ s, raw, k: parseKeyword(raw), row: report.find((r) => r.adSetId === s.id && r.raw === raw) })));
  const mOf = (row: KeywordRow | undefined): M | null => (draftOnly || !row ? null : row);
  const { rows, sorter, filter } = useRows(
    all,
    (r, k) => (k === "kw" ? (r.k?.text ?? r.raw) : k === "match" ? (r.k ? MATCH_LABEL[r.k.match] : null) : k === "group" ? r.s.name : k === "qs" ? (r.row?.qs ?? null) : metric(mOf(r.row), k)),
    (r) => `${r.raw} ${r.s.name}`,
  );
  return (
    <Wrap title="Słowa kluczowe do wyszukiwania" filter={filter}>
      <RangeNote range={range} />
      <table className="gg-table">
        <thead>
          <tr>
            <Th k="kw" label="Słowo kluczowe" t={sorter} />
            <Th k="match" label="Typ dopasowania" t={sorter} />
            <Th k="group" label="Grupa reklam" t={sorter} />
            <th>Stan</th>
            <Th
              k="qs"
              label="Wynik jakości"
              t={sorter}
              numeric
              tip={<InfoTip>Ocena 1–10 z trzech składowych (kliknij „i” przy wyniku w wierszu). Ranking reklamy = stawka × Wynik jakości, więc wyższy wynik to lepsza pozycja i niższy koszt kliknięcia.</InfoTip>}
            />
            <MetricHead t={sorter} />
          </tr>
        </thead>
        <tbody>
          {all.length === 0 && (
            <tr>
              <td colSpan={12} className="gg-table__empty">
                Brak słów kluczowych.
              </td>
            </tr>
          )}
          <NoMatch cols={12} filter={filter} />
          {rows.map(({ s, raw, k, row }) => (
            <tr key={`${s.id}-${raw}`} className={s.on ? "" : "is-off"}>
              <td className="gg-table__name">
                {onEdit ? (
                  <button type="button" className="gg-link" title="Edytuj słowa kluczowe tej grupy reklam" onClick={() => onEdit(s.id)}>
                    {raw}
                  </button>
                ) : (
                  raw
                )}
              </td>
              <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
              <td>{s.name}</td>
              <td>{draftOnly ? <span className="gg-status gg-status--draft">Wersja robocza</span> : row && row.qs <= 3 ? <span className="gg-status gg-status--warn">Rzadko wyświetlane (niski Wynik jakości)</span> : <Status on={s.on} draftOnly={false} />}</td>
              <td className="num">{row ? <QsCell k={row} /> : "—"}</td>
              <MetricCells m={mOf(row)} />
            </tr>
          ))}
        </tbody>
      </table>
    </Wrap>
  );
}

/**
 * Raport wyszukiwanych haseł: prawdziwe zapytania, przy których wyświetliła się reklama, z akcjami
 * „Dodaj jako słowo kluczowe” i „Dodaj jako wykluczające słowo kluczowe” (dla wszystkich zaznaczonych naraz).
 * `pending` to kampania z jeszcze nieopublikowanymi zmianami (wersja robocza albo decyzje od jutra).
 */
export function TermsTable({
  c,
  sim,
  onAddKeywords,
  onAddNegatives,
  note,
  pending,
  range = null,
}: {
  c: Campaign;
  sim: SimResult | null;
  onAddKeywords?: (texts: string[], adSetId: string) => void;
  onAddNegatives?: (texts: string[]) => void;
  note?: ReactNode;
  pending?: { campaign: Campaign; label: string };
  range?: DayRange;
}) {
  const report: TermRow[] = sim?.search?.terms ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  const [match, setMatch] = useState<"exact" | "phrase" | "broad">("exact");
  const [group, setGroup] = useState(c.adSets[0]?.id ?? "");
  const { rows, sorter, filter } = useRows(report, (r, k) => (k === "term" ? r.text : k === "group" ? (c.adSets.find((s) => s.id === r.adSetId)?.name ?? null) : metric(r, k)), (r) => `${r.text} ${r.raw ?? ""}`);
  const total = rows.reduce((a, r) => ({ impressions: a.impressions + r.impressions, clicks: a.clicks + r.clicks, cost: a.cost + r.cost, conversions: a.conversions + r.conversions }), ZERO);
  const can = !!(onAddKeywords || onAddNegatives);
  const toggle = (t: string) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  const visible = rows.map((r) => r.text);
  const allPicked = visible.length > 0 && visible.every((t) => picked.includes(t));
  const pendingNeg = new Set((pending?.campaign.google?.negatives ?? []).map((n) => parseKeyword(n)?.text));
  const pendingKw = new Set((pending?.campaign.adSets ?? []).flatMap((s) => s.keywords ?? []).map((k) => parseKeyword(k)?.text));
  const targetGroup = c.adSets.some((s) => s.id === group) ? group : (c.adSets[0]?.id ?? "");
  return (
    <Wrap title="Wyszukiwane hasła" filter={filter}>
      {picked.length > 0 && can && (
        <div className="gg-actionbar">
          <span>Wybrano: {picked.length}</span>
          <select className="gg-select" aria-label="Typ dopasowania" value={match} onChange={(e) => setMatch(e.target.value as typeof match)}>
            <option value="exact">{MATCH_LABEL.exact}</option>
            <option value="phrase">{MATCH_LABEL.phrase}</option>
            <option value="broad">{MATCH_LABEL.broad}</option>
          </select>
          {onAddKeywords && (
            <>
              <select className="gg-select" aria-label="Grupa reklam" value={targetGroup} onChange={(e) => setGroup(e.target.value)}>
                {c.adSets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button type="button" className="gg-btn gg-btn--small" onClick={() => (onAddKeywords(picked.map((t) => formatKeyword({ text: t, match })), targetGroup), setPicked([]))}>
                <Icon name="plus" size={14} /> Dodaj jako słowo kluczowe
              </button>
            </>
          )}
          {onAddNegatives && (
            <button type="button" className="gg-btn gg-btn--small" onClick={() => (onAddNegatives(picked.map((t) => formatKeyword({ text: t, match }))), setPicked([]))}>
              <Icon name="close" size={14} /> Dodaj jako wykluczające słowo kluczowe
            </button>
          )}
          <button type="button" className="gg-btn gg-btn--small" onClick={() => setPicked([])}>
            Anuluj
          </button>
        </div>
      )}
      {note && <div className="gg-note" style={{ margin: 12 }}>{note}</div>}
      <RangeNote range={range} />
      <table className="gg-table">
        <thead>
          <tr>
            <th>
              {can && rows.length > 0 && (
                <input type="checkbox" aria-label="Zaznacz wszystkie widoczne hasła" checked={allPicked} onChange={() => setPicked((p) => (allPicked ? p.filter((t) => !visible.includes(t)) : [...new Set([...p, ...visible])]))} />
              )}
            </th>
            <Th k="term" label="Wyszukiwane hasło" t={sorter} />
            <th>Typ dopasowania</th>
            <th>Stan dodania/wykluczenia</th>
            <th>Słowo kluczowe</th>
            <Th k="group" label="Grupa reklam" t={sorter} />
            <MetricHead t={sorter} />
          </tr>
        </thead>
        <tbody>
          {report.length === 0 && (
            <tr>
              <td colSpan={13} className="gg-table__empty">
                Brak danych: raport pojawi się po opublikowaniu kampanii.
              </td>
            </tr>
          )}
          <NoMatch cols={13} filter={filter} />
          {rows.map((r) => {
            const k = r.raw ? parseKeyword(r.raw) : null;
            return (
              <tr key={r.text}>
                <td>{can && <input type="checkbox" aria-label={`Zaznacz: ${r.text}`} checked={picked.includes(r.text)} onChange={() => toggle(r.text)} />}</td>
                <td className="gg-table__name">{r.text}</td>
                <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
                <td>
                  {r.status === "added" ? (
                    <span className="gg-term-added">Dodano</span>
                  ) : r.status === "excluded" ? (
                    <span className="gg-term-excluded">Wykluczono</span>
                  ) : pending && pendingNeg.has(r.text) ? (
                    <span className="gg-term-excluded">Wykluczono ({pending.label})</span>
                  ) : pending && pendingKw.has(r.text) ? (
                    <span className="gg-term-added">Dodano ({pending.label})</span>
                  ) : (
                    "Brak"
                  )}
                </td>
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
              <td colSpan={5}>{filter.q ? `Razem: ${rows.length} pasujących haseł` : "Razem: wyszukiwane hasła"}</td>
              <MetricCells m={total} />
            </tr>
          </tfoot>
        )}
      </table>
    </Wrap>
  );
}

export function NegativesTable({ c, onRemove, onAdd }: { c: Campaign; onRemove?: (raw: string) => void; onAdd?: (texts: string[]) => void }) {
  const list = c.google?.negatives ?? [];
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { rows, sorter, filter } = useRows(list, (raw, k) => (k === "kw" ? (parseKeyword(raw)?.text ?? raw) : k === "match" ? MATCH_LABEL[parseKeyword(raw)?.match ?? "broad"] : null), (raw) => raw);
  const add = () => {
    const parsed = parseKeywordList(text);
    if (parsed.length === 0) return setError("Wpisz słowo, np. praca, \"za darmo\" albo [kurs hydraulika].");
    const fresh = parsed.filter((x) => !list.includes(x));
    if (fresh.length === 0) return setError("To wykluczenie już jest na liście.");
    onAdd!(fresh);
    setText("");
    setError(null);
  };
  return (
    <Wrap
      title="Wykluczające słowa kluczowe (kampania)"
      filter={filter}
      toolbar={
        onAdd && (
          <form
            className="gg-row gg-addneg"
            style={{ gap: 6 }}
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <input className="gg-input gg-input--sm" style={{ width: 240 }} maxLength={120} placeholder={'np. praca albo "za darmo"'} aria-label="Nowe wykluczające słowo kluczowe" value={text} onChange={(e) => (setText(e.target.value), setError(null))} />
            <button type="submit" className="gg-btn gg-btn--small gg-btn--outline">
              <Icon name="plus" size={14} /> Dodaj
            </button>
          </form>
        )
      }
    >
      {error && (
        <div className="gg-err" style={{ padding: "8px 16px" }}>
          <Icon name="error" size={14} /> {error}
        </div>
      )}
      <table className="gg-table">
        <thead>
          <tr>
            <Th k="kw" label="Wykluczające słowo kluczowe" t={sorter} />
            <Th k="match" label="Typ dopasowania" t={sorter} />
            <th>Poziom</th>
            {onRemove && <th />}
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <tr>
              <td colSpan={4} className="gg-table__empty">
                Brak wykluczających słów kluczowych.{onAdd ? " Dodaj je polem powyżej albo z raportu „Wyszukiwane hasła”." : ""}
              </td>
            </tr>
          )}
          <NoMatch cols={4} filter={filter} />
          {rows.map((raw) => {
            const k = parseKeyword(raw);
            return (
              <tr key={raw}>
                <td className="gg-table__name">{raw}</td>
                <td>{k ? MATCH_LABEL[k.match] : "—"}</td>
                <td>Kampania</td>
                {onRemove && (
                  <td>
                    <button type="button" className="ads-iconbtn" aria-label={`Usuń ${raw}`} title="Usuń z wersji roboczej" onClick={() => onRemove(raw)}>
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
          <dd style={{ color: "var(--ads-google-orange-ink)" }}>{pct(s.lostRank, 0)}</dd>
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
