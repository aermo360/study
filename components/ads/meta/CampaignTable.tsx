"use client";

import { useState } from "react";
import { creativeOf } from "@/lib/ads/creatives/library";
import { dec, num, pct, plural, zl } from "@/lib/ads/format";
import { resultLabel } from "@/lib/ads/labels";
import type { Budget, Campaign, Decision } from "@/lib/ads/model";
import { labelOf, type PlatformDef } from "@/lib/ads/platforms/types";
import { DELIVERY_LABEL, type Delivery, type EntityResult, type Metrics, type SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { Icon, InfoTip, Modal, Toggle } from "../ui";
import { useDialogKeys } from "./helpers";

type Level = "campaign" | "adSet" | "ad";
type Range = "all" | "last3" | "last1";

/** Suma wierszy dziennych w wybranym zakresie dni. */
function sumRange(e: EntityResult, range: Range): Metrics & { frequency: number } {
  const rows = range === "all" ? e.days : e.days.slice(range === "last3" ? -3 : -1);
  const t = rows.reduce(
    (a, r) => ({
      spend: a.spend + r.spend,
      impressions: a.impressions + r.impressions,
      reach: a.reach + r.reach,
      clicks: a.clicks + r.clicks,
      lpv: a.lpv + r.lpv,
      outcomes: a.outcomes + r.outcomes,
      revenue: a.revenue + r.revenue,
      tracked: a.tracked + r.tracked,
      trackedValue: a.trackedValue + r.trackedValue,
      results: a.results + r.results,
    }),
    { spend: 0, impressions: 0, reach: 0, clicks: 0, lpv: 0, outcomes: 0, revenue: 0, tracked: 0, trackedValue: 0, results: 0 },
  );
  return { ...t, frequency: t.reach > 0 ? t.impressions / t.reach : 0 };
}

const DOT: Record<Delivery, string> = {
  active: "green",
  limited_audience: "green",
  learning: "blue",
  learning_limited: "yellow",
  rejected: "red",
  off: "grey",
  not_delivering: "grey",
  completed: "grey",
  scheduled: "blue",
};

function budgetText(b: Budget | null): string {
  if (!b) return "—";
  return `${zl(b.amount)} ${b.kind === "daily" ? "Dziennie" : "Całkowity"}`;
}

export type Pending = { decisions: Decision[]; day: number };

type SortKey = "name" | "results" | "cpr" | "spend" | "reach" | "impressions" | "frequency" | "cpm" | "ctr" | "roas" | "ends";
type Row = { name: string; ends: string; m: (Metrics & { frequency: number }) | null; noPixel: boolean };

/** Wartość kolumny do sortowania; null = brak danych (zawsze na końcu). */
function sortValue(r: Row, key: SortKey): number | string | null {
  const m = r.m;
  if (key === "name") return r.name.toLowerCase();
  if (key === "ends") return r.ends;
  if (!m) return null;
  const v: Record<Exclude<SortKey, "name" | "ends">, number | null> = {
    results: r.noPixel ? null : m.results,
    cpr: m.results > 0 && !r.noPixel ? m.spend / m.results : null,
    spend: m.spend,
    reach: m.reach,
    impressions: m.impressions,
    frequency: m.reach > 0 ? m.frequency : null,
    cpm: m.impressions > 0 ? (m.spend / m.impressions) * 1000 : null,
    ctr: m.impressions > 0 ? m.clicks / m.impressions : null,
    roas: m.spend > 0 && m.trackedValue > 0 ? m.trackedValue / m.spend : null,
  };
  return v[key];
}

export function CampaignTable({
  campaign,
  sim,
  platform,
  draftOnly,
  onCreate,
  onEdit,
  onToggle,
  onNote,
  rounds,
  onDecide,
  available,
}: {
  campaign: Campaign | null;
  sim: SimResult | null;
  platform: PlatformDef;
  /** Kampania jest tylko szkicem (nieopublikowana). */
  draftOnly: boolean;
  onCreate?: () => void;
  /** Otwiera edytor; z id wiersza: od razu na tym zestawie lub reklamie. */
  onEdit?: (id?: string) => void;
  /** Szkic w tabeli: przełącznik włącza/wyłącza element szkicu. */
  onToggle?: (id: string, on: boolean) => void;
  /** Krótkie wyjaśnienie, gdy ktoś kliknie element, którego teraz nie da się zmienić. */
  onNote?: (text: string) => void;
  /** Rundy: zmiany w tabeli to decyzje od jutra. */
  rounds?: { day: number; lastDay: number; final: boolean };
  onDecide?: (d: Decision) => void;
  available?: string[];
}) {
  const [level, setLevel] = useState<Level>("campaign");
  const [range, setRange] = useState<Range>("all");
  const [budgetEdit, setBudgetEdit] = useState<{ id: string; amount: number } | null>(null);
  const [swap, setSwap] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);

  const c = campaign;
  const entities: { id: string; name: string; on: boolean; delivery: Delivery | null; budget: string; bid: string; ends: string; result: EntityResult | null; event: string; kind: Level; canBudget: boolean; mediaId?: string }[] = [];
  if (c && c.objective) {
    const bid = labelOf(platform.bidStrategies, c.bidStrategy);
    if (level === "campaign") {
      const r = sim?.campaign ?? null;
      entities.push({ id: c.id, name: c.name || "Nowa kampania", on: c.on, delivery: draftOnly ? null : r?.delivery ?? null, budget: c.campaignBudget ? budgetText(c.budget) : "Używanie budżetu zestawu reklam", bid, ends: c.adSets.map((s) => s.end).filter(Boolean).sort().at(-1) ?? "Trwa", result: r, event: c.adSets[0]?.event ?? "", kind: "campaign", canBudget: c.campaignBudget });
    } else if (level === "adSet") {
      for (const s of c.adSets) {
        const r = sim?.adSets.find((x) => x.id === s.id) ?? null;
        entities.push({ id: s.id, name: s.name, on: s.on, delivery: draftOnly ? null : r?.delivery ?? null, budget: c.campaignBudget ? "Budżet kampanii" : budgetText(s.budget), bid, ends: s.end ?? "Trwa", result: r, event: s.event, kind: "adSet", canBudget: !c.campaignBudget });
      }
    } else {
      for (const s of c.adSets)
        for (const a of s.ads) {
          const r = sim?.ads.find((x) => x.id === a.id) ?? null;
          entities.push({ id: a.id, name: a.name, on: a.on, delivery: draftOnly ? null : r?.delivery ?? null, budget: "—", bid: "—", ends: s.end ?? "Trwa", result: r, event: s.event, kind: "ad", canBudget: false, mediaId: a.media[0]?.id });
        }
    }
  }

  const totals = sim ? sumRange(sim.campaign, range) : null;
  const toggleNow = rounds && !rounds.final ? (id: string, on: boolean) => onDecide?.({ day: rounds.day + 1, kind: "toggle", target: id, on }) : !rounds ? onToggle : undefined;
  const lockedWhy = rounds?.final ? "Kampania jest zakończona: niczego już nie włączysz ani nie wyłączysz." : "To opublikowana wersja z wynikami. Włącz lub wyłącz element w edytorze („Edytuj”) i opublikuj ponownie.";

  const q = query.trim().toLowerCase();
  const rows = entities
    .map((e) => {
      const m = e.result ? sumRange(e.result, range) : null;
      const kind = e.result?.resultKind ?? null;
      const noPixel = !!(m && (kind === "conversion" || kind === "value") && m.tracked === 0 && m.spend > 0);
      return { e, name: e.name, ends: e.ends, m, noPixel, kind };
    })
    .filter((r) => !q || r.name.toLowerCase().includes(q));
  if (sort) {
    rows.sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }
  /** Nagłówek kolumny, który sortuje: 1. klik malejąco (liczby) / A–Z (tekst), 2. odwrotnie, 3. bez sortowania. */
  const th = (key: SortKey, label: string, className?: string) => {
    const dir = sort?.key === key ? sort.dir : null;
    const first = key === "name" || key === "ends" ? 1 : -1;
    const next = () => setSort(dir === null ? { key, dir: first } : dir === first ? { key, dir: first === 1 ? -1 : 1 } : null);
    return (
      <th className={className} aria-sort={dir === null ? undefined : dir === 1 ? "ascending" : "descending"}>
        <button type="button" className={`ads-sort${dir ? " is-on" : ""}`} onClick={next} title="Sortuj">
          {label}
          <span className="ads-sort__arrow" aria-hidden>
            {dir === null ? "↕" : dir === 1 ? "▲" : "▼"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <div className="ads-tablewrap">
      <div className="ads-folders" role="tablist">
        {(
          [
            ["campaign", "campaign", platform.levels.campaign === "Kampania" ? "Kampanie" : platform.levels.campaign],
            ["adSet", "adset", platform.levels.adSets],
            ["ad", "ad", platform.levels.ads],
          ] as const
        ).map(([l, icon, label]) => (
          <button key={l} type="button" role="tab" aria-selected={level === l} className={level === l ? "is-active" : ""} onClick={() => setLevel(l)}>
            <Icon name={icon} /> {label}
          </button>
        ))}
      </div>
      <div className="ads-toolbar">
        {onCreate && (
          <button type="button" className="ads-btn ads-btn--create" onClick={onCreate}>
            <Icon name="plus" size={14} /> Utwórz
          </button>
        )}
        {onEdit && (
          <button type="button" className="ads-btn" onClick={() => onEdit()}>
            <Icon name="pencil" size={14} /> Edytuj
          </button>
        )}
        <span className="ads-toolbar__spacer" />
        {entities.length > 0 && (
          <label className="ads-search ads-table-search">
            <Icon name="search" size={14} />
            <input className="ads-input ads-input--bare" type="search" placeholder="Szukaj według nazwy" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQuery("")} aria-label="Szukaj według nazwy" />
          </label>
        )}
        {sim && (
          <label className="ads-range">
            <Icon name="calendar" size={14} />
            <select className="ads-select ads-select--bare" value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label="Zakres dat">
              <option value="all">
                Dni 1–{sim.days} ({sim.campaign.days[0]?.date} – {sim.campaign.days.at(-1)?.date})
              </option>
              <option value="last3">Ostatnie 3 dni</option>
              <option value="last1">Ostatni dzień (dzień {sim.days})</option>
            </select>
          </label>
        )}
      </div>
      <div className="ads-table-scroll">
        <table className="ads-table">
          <thead>
            <tr>
              <th className="ads-table__toggle">Wył./Wł.</th>
              {th("name", level === "campaign" ? "Kampania" : level === "adSet" ? platform.levels.adSet : platform.levels.ad, "ads-table__name")}
              <th>Dostarczanie</th>
              {level !== "ad" && <th>Strategia określania stawek</th>}
              {level !== "ad" && <th>Budżet</th>}
              {th("results", "Wyniki", "num")}
              {th("cpr", "Koszt na wynik", "num")}
              {th("spend", "Wydana kwota", "num")}
              {th("reach", "Zasięg", "num")}
              {th("impressions", "Wyświetlenia", "num")}
              {th("frequency", "Częstotliwość", "num")}
              {th("cpm", "CPM", "num")}
              {th("ctr", "CTR (kliknięcia linku)", "num")}
              {th("roas", "ROAS zakupów", "num")}
              {th("ends", "Zakończenie")}
            </tr>
          </thead>
          <tbody>
            {entities.length === 0 && (
              <tr>
                <td colSpan={15} className="ads-table__empty">
                  {onCreate ? "Nie masz jeszcze kampanii. Kliknij „Utwórz”, żeby zacząć." : "Brak kampanii."}
                </td>
              </tr>
            )}
            {entities.length > 0 && rows.length === 0 && (
              <tr>
                <td colSpan={15} className="ads-table__empty">
                  Nic nie pasuje do „{query.trim()}”.{" "}
                  <button type="button" className="ads-link" onClick={() => setQuery("")}>
                    Wyczyść wyszukiwanie
                  </button>
                </td>
              </tr>
            )}
            {rows.map(({ e, m, noPixel, kind }) => {
              const results = m ? m.results : 0;
              return (
                <tr key={e.id} className={!e.on ? "is-off" : ""}>
                  <td className="ads-table__toggle">
                    {toggleNow ? (
                      <Toggle label={`Włącz/wyłącz: ${e.name}`} on={e.on} onChange={(v) => toggleNow(e.id, v)} />
                    ) : onNote ? (
                      <span className="ads-locked">
                        <Toggle label={`Włącz/wyłącz: ${e.name} (teraz niedostępne)`} on={e.on} onChange={() => onNote(lockedWhy)} />
                      </span>
                    ) : (
                      <Toggle label={`Włącz/wyłącz: ${e.name}`} on={e.on} disabled onChange={() => {}} />
                    )}
                  </td>
                  <td className="ads-table__name">
                    <span className="ads-table__namecell">
                      {e.mediaId && <MediaThumb media={{ kind: "library", id: e.mediaId }} className="ads-table__thumb" />}
                      <span>
                        <button type="button" className="ads-link ads-link--strong" onClick={() => onEdit?.(e.id)} disabled={!onEdit}>
                          {e.name || "—"}
                        </button>
                        {rounds && !rounds.final && e.kind === "ad" && (
                          <button type="button" className="ads-link ads-table__action" onClick={() => setSwap(e.id)}>
                            <Icon name="swap" size={13} /> Podmień kreację
                          </button>
                        )}
                      </span>
                    </span>
                  </td>
                  <td>
                    {draftOnly ? (
                      <span className="ads-status">
                        <span className="ads-status__dot ads-status__dot--grey" /> Wersja robocza
                      </span>
                    ) : e.delivery ? (
                      <span className="ads-status">
                        <span className={`ads-status__dot ads-status__dot--${DOT[e.delivery]}`} /> {DELIVERY_LABEL[e.delivery]}
                        {(e.delivery === "learning" || e.delivery === "learning_limited") && e.kind !== "ad" && e.result && (
                          <InfoTip label="Postęp fazy nauki">
                            <strong>Postęp fazy nauki</strong>
                            <span className="ads-learn">
                              <span style={{ width: `${Math.min(100, (e.result.days.slice(-7).reduce((n, d) => n + d.results, 0) / platform.bench.learningEvents) * 100)}%` }} />
                            </span>
                            {resultLabel(e.result.resultKind, e.event)}: {num(e.result.days.slice(-7).reduce((n, d) => n + d.results, 0))} / {platform.bench.learningEvents}
                            <br />
                            <small>W ostatnich 7 dniach. Po utworzeniu zestawu albo istotnej edycji system uczy się, jak wyświetlać reklamy; wtedy wyniki się wahają, a koszty są wyższe. Unikaj edycji w fazie nauki. Może to potrwać do 7 dni.</small>
                          </InfoTip>
                        )}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  {level !== "ad" && <td>{e.bid}</td>}
                  {level !== "ad" && (
                    <td>
                      {e.canBudget && rounds && !rounds.final ? (
                        <button type="button" className="ads-link" onClick={() => setBudgetEdit({ id: e.id, amount: currentBudget(c!, e.id) })}>
                          {e.budget} <Icon name="pencil" size={12} />
                        </button>
                      ) : (
                        e.budget
                      )}
                    </td>
                  )}
                  <td className="num">
                    {m ? (
                      <>
                        {noPixel ? "—" : num(results)}
                        <small>{resultLabel(kind, e.event)}</small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="num">{m && results > 0 && !noPixel ? zl(m.spend / results) : "—"}</td>
                  <td className="num">{m ? zl(m.spend) : "—"}</td>
                  <td className="num">{m ? num(m.reach) : "—"}</td>
                  <td className="num">{m ? num(m.impressions) : "—"}</td>
                  <td className="num">{m && m.reach > 0 ? dec(m.frequency) : "—"}</td>
                  <td className="num">{m && m.impressions > 0 ? zl((m.spend / m.impressions) * 1000) : "—"}</td>
                  <td className="num">{m && m.impressions > 0 ? pct(m.clicks / m.impressions) : "—"}</td>
                  <td className="num">{m && m.spend > 0 && m.trackedValue > 0 ? dec(m.trackedValue / m.spend) : "—"}</td>
                  <td>{e.ends}</td>
                </tr>
              );
            })}
          </tbody>
          {totals && rows.length > 1 && (
            <tfoot>
              <tr>
                <td />
                <td>
                  Wyniki z {entities.length} {plural(entities.length, "elementu", "elementów", "elementów")}
                  {rows.length < entities.length && <small className="ads-muted"> (cała kampania, nie tylko wyszukane)</small>}
                </td>
                <td />
                {level !== "ad" && <td />}
                {level !== "ad" && <td />}
                <td className="num">—</td>
                <td className="num">—</td>
                <td className="num">{zl(totals.spend)}</td>
                <td className="num">{num(totals.reach)}</td>
                <td className="num">{num(totals.impressions)}</td>
                <td className="num">{totals.reach > 0 ? dec(totals.frequency) : "—"}</td>
                <td className="num">{totals.impressions > 0 ? zl((totals.spend / totals.impressions) * 1000) : "—"}</td>
                <td className="num">{totals.impressions > 0 ? pct(totals.clicks / totals.impressions) : "—"}</td>
                <td className="num">{totals.spend > 0 && totals.trackedValue > 0 ? dec(totals.trackedValue / totals.spend) : "—"}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {budgetEdit && rounds && (
        <BudgetDialog
          amount={budgetEdit.amount}
          day={rounds.day + 1}
          onClose={() => setBudgetEdit(null)}
          onSave={(amount) => {
            onDecide?.({ day: rounds.day + 1, kind: "budget", target: budgetEdit.id, amount });
            setBudgetEdit(null);
          }}
        />
      )}
      {swap && rounds && (
        <SwapDialog
          available={available ?? []}
          day={rounds.day + 1}
          onClose={() => setSwap(null)}
          onPick={(mediaId) => {
            onDecide?.({ day: rounds.day + 1, kind: "swap", target: swap, mediaId });
            setSwap(null);
          }}
        />
      )}
    </div>
  );
}

function currentBudget(c: Campaign, id: string): number {
  if (c.id === id) return c.budget?.amount ?? 0;
  return c.adSets.find((s) => s.id === id)?.budget?.amount ?? 0;
}

const MIN_BUDGET = 5;

function BudgetDialog({ amount: initial, day, onClose, onSave }: { amount: number; day: number; onClose: () => void; onSave: (amount: number) => void }) {
  useDialogKeys(onClose);
  const [amount, setAmount] = useState(initial);
  const ok = Number.isFinite(amount) && amount >= MIN_BUDGET;
  return (
    <Modal
      title="Edytuj budżet"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="ads-btn" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="ads-btn ads-btn--primary" disabled={!ok} onClick={() => onSave(amount)}>
            Zapisz od dnia {day}
          </button>
        </>
      }
    >
      <div className="ads-money">
        <input className="ads-input" type="number" min={MIN_BUDGET} step={1} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} onKeyDown={(e) => e.key === "Enter" && ok && onSave(amount)} aria-label="Nowy budżet dzienny" />
        <span>zł dziennie</span>
      </div>
      {!ok && <p className="ads-field__msg ads-field__msg--error">Budżet dzienny musi wynosić co najmniej {MIN_BUDGET} zł.</p>}
      <p className="ads-muted">Zmiana budżetu o więcej niż ok. 20% to „istotna edycja”: zestaw wraca do fazy nauki.</p>
    </Modal>
  );
}

function SwapDialog({ available, day, onClose, onPick }: { available: string[]; day: number; onClose: () => void; onPick: (mediaId: string) => void }) {
  useDialogKeys(onClose);
  return (
    <Modal title="Podmień kreację" onClose={onClose} wide>
      <p className="ads-muted">Nowa kreacja zacznie się wyświetlać od dnia {day}. Podmiana kreacji to istotna edycja (restart fazy nauki zestawu), ale „odświeża” zmęczonych odbiorców.</p>
      <div className="ads-library">
        {available.map((id) => {
          const cr = creativeOf(id);
          if (!cr) return null;
          return (
            <button key={id} type="button" className="ads-library__item" onClick={() => onPick(id)}>
              <span className="ads-library__img">
                <MediaThumb media={{ kind: "library", id }} />
              </span>
              <span className="ads-library__name">{cr.file}</span>
              <span className="ads-library__meta">
                {cr.kind === "video" ? "Film" : "Obraz"} · {cr.aspect}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
