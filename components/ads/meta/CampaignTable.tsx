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

export function CampaignTable({
  campaign,
  sim,
  platform,
  draftOnly,
  onCreate,
  onEdit,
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
  onEdit?: () => void;
  /** Rundy: zmiany w tabeli to decyzje od jutra. */
  rounds?: { day: number; lastDay: number; final: boolean };
  onDecide?: (d: Decision) => void;
  available?: string[];
}) {
  const [level, setLevel] = useState<Level>("campaign");
  const [range, setRange] = useState<Range>("all");
  const [budgetEdit, setBudgetEdit] = useState<{ id: string; amount: number } | null>(null);
  const [swap, setSwap] = useState<string | null>(null);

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
  const decideToggle = (id: string, on: boolean) => rounds && onDecide?.({ day: rounds.day + 1, kind: "toggle", target: id, on });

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
          <button type="button" className="ads-btn" onClick={onEdit}>
            <Icon name="pencil" size={14} /> Edytuj
          </button>
        )}
        <span className="ads-toolbar__spacer" />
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
              <th className="ads-table__name">{level === "campaign" ? "Kampania" : level === "adSet" ? platform.levels.adSet : platform.levels.ad}</th>
              <th>Dostarczanie</th>
              {level !== "ad" && <th>Strategia określania stawek</th>}
              {level !== "ad" && <th>Budżet</th>}
              <th className="num">Wyniki</th>
              <th className="num">Koszt na wynik</th>
              <th className="num">Wydana kwota</th>
              <th className="num">Zasięg</th>
              <th className="num">Wyświetlenia</th>
              <th className="num">Częstotliwość</th>
              <th className="num">CPM</th>
              <th className="num">CTR (kliknięcia linku)</th>
              <th className="num">ROAS zakupów</th>
              <th>Zakończenie</th>
            </tr>
          </thead>
          <tbody>
            {entities.length === 0 && (
              <tr>
                <td colSpan={15} className="ads-table__empty">
                  Nie masz jeszcze kampanii. Kliknij „Utwórz”, żeby zacząć.
                </td>
              </tr>
            )}
            {entities.map((e) => {
              const m = e.result ? sumRange(e.result, range) : null;
              const kind = e.result?.resultKind ?? null;
              const tracked = kind === "conversion" || kind === "value";
              const noPixel = tracked && m && m.tracked === 0 && m.spend > 0;
              const results = m ? m.results : 0;
              return (
                <tr key={e.id} className={!e.on ? "is-off" : ""}>
                  <td className="ads-table__toggle">
                    <Toggle label={`Włącz/wyłącz: ${e.name}`} on={e.on} disabled={!rounds || rounds.final} onChange={(v) => decideToggle(e.id, v)} />
                  </td>
                  <td className="ads-table__name">
                    <span className="ads-table__namecell">
                      {e.mediaId && <MediaThumb media={{ kind: "library", id: e.mediaId }} className="ads-table__thumb" />}
                      <span>
                        <button type="button" className="ads-link ads-link--strong" onClick={onEdit} disabled={!onEdit}>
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
          {totals && entities.length > 1 && (
            <tfoot>
              <tr>
                <td />
                <td>Wyniki z {entities.length} {plural(entities.length, "elementu", "elementów", "elementów")}</td>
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
        <Modal
          title="Edytuj budżet"
          onClose={() => setBudgetEdit(null)}
          footer={
            <>
              <button type="button" className="ads-btn" onClick={() => setBudgetEdit(null)}>
                Anuluj
              </button>
              <button
                type="button"
                className="ads-btn ads-btn--primary"
                onClick={() => {
                  onDecide?.({ day: rounds.day + 1, kind: "budget", target: budgetEdit.id, amount: budgetEdit.amount });
                  setBudgetEdit(null);
                }}
              >
                Zapisz od dnia {rounds.day + 1}
              </button>
            </>
          }
        >
          <div className="ads-money">
            <input className="ads-input" type="number" min={5} step={1} value={budgetEdit.amount} onChange={(e) => setBudgetEdit({ ...budgetEdit, amount: Number(e.target.value) })} aria-label="Nowy budżet dzienny" />
            <span>zł dziennie</span>
          </div>
          <p className="ads-muted">Zmiana budżetu o więcej niż ok. 20% to „istotna edycja”: zestaw wraca do fazy nauki.</p>
        </Modal>
      )}
      {swap && rounds && (
        <Modal title="Podmień kreację" onClose={() => setSwap(null)} wide>
          <p className="ads-muted">Nowa kreacja zacznie się wyświetlać od dnia {rounds.day + 1}. Podmiana kreacji to istotna edycja (restart fazy nauki zestawu), ale „odświeża” zmęczonych odbiorców.</p>
          <div className="ads-library">
            {(available ?? []).map((id) => {
              const cr = creativeOf(id);
              if (!cr) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className="ads-library__item"
                  onClick={() => {
                    onDecide?.({ day: rounds.day + 1, kind: "swap", target: swap, mediaId: id });
                    setSwap(null);
                  }}
                >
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
      )}
    </div>
  );
}

function currentBudget(c: Campaign, id: string): number {
  if (c.id === id) return c.budget?.amount ?? 0;
  return c.adSets.find((s) => s.id === id)?.budget?.amount ?? 0;
}
