"use client";

import { useState } from "react";
import { dec, num, pct, zl } from "@/lib/ads/format";
import type { Budget, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import type { Delivery, EntityResult, Metrics, SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { Icon, InfoTip, Toggle } from "../ui";
import { TT_DELIVERY, TT_DOT, ttResultLabel } from "./labels";

type Level = "campaign" | "adSet" | "ad";
type Range = "all" | "last3" | "last1";

function sumRange(e: EntityResult, range: Range): Metrics & { frequency: number } {
  const rows = range === "all" ? e.days : e.days.slice(range === "last3" ? -3 : -1);
  const zero: Metrics = { spend: 0, impressions: 0, reach: 0, clicks: 0, lpv: 0, outcomes: 0, revenue: 0, tracked: 0, trackedValue: 0, results: 0 };
  const t = rows.reduce<Metrics>(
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
    zero,
  );
  return { ...t, frequency: t.reach > 0 ? t.impressions / t.reach : 0 };
}

function budgetText(b: Budget | null): string {
  if (!b || !b.amount) return "—";
  return `${b.kind === "daily" ? "Dzienny" : "Całkowity"}: ${zl(b.amount)}`;
}

type Row = { id: string; name: string; on: boolean; delivery: Delivery | null; budget: string; result: EntityResult | null; event: string; kind: Level; mediaId?: string };

/** Tabela kampanii jak w TikTok Ads Manager: zakładki Kampania / Grupa reklam / Reklama, stan z fazą nauki, koszty. */
export function TikTokTable({ campaign: c, sim, platform, draftOnly, onCreate, onEdit }: { campaign: Campaign | null; sim: SimResult | null; platform: PlatformDef; draftOnly: boolean; onCreate?: () => void; onEdit?: () => void }) {
  const [level, setLevel] = useState<Level>("campaign");
  const [range, setRange] = useState<Range>("all");

  const rows: Row[] = [];
  if (c && c.objective) {
    if (level === "campaign") {
      rows.push({ id: c.id, name: c.name || "Nowa kampania", on: c.on, delivery: draftOnly ? null : sim?.campaign.delivery ?? null, budget: c.campaignBudget ? budgetText(c.budget) : "Bez limitu", result: sim?.campaign ?? null, event: c.adSets[0]?.event ?? "", kind: "campaign" });
    } else if (level === "adSet") {
      for (const s of c.adSets) {
        const r = sim?.adSets.find((x) => x.id === s.id) ?? null;
        rows.push({ id: s.id, name: s.name, on: s.on, delivery: draftOnly ? null : r?.delivery ?? null, budget: c.campaignBudget ? "Budżet kampanii" : budgetText(s.budget), result: r, event: s.event, kind: "adSet" });
      }
    } else {
      for (const s of c.adSets)
        for (const a of s.ads) {
          const r = sim?.ads.find((x) => x.id === a.id) ?? null;
          rows.push({ id: a.id, name: a.name, on: a.on, delivery: draftOnly ? null : r?.delivery ?? null, budget: "—", result: r, event: s.event, kind: "ad", mediaId: a.media[0]?.kind === "library" ? a.media[0].id : undefined });
        }
    }
  }

  return (
    <div className="tt-table">
      <div className="tt-filters">
        <button type="button" className="tt-btn tt-btn--grey" disabled>
          <Icon name="plus" size={14} /> Filtry
        </button>
        <span className="tt-search">
          <input className="tt-input" placeholder="Szukaj po nazwie lub ID" aria-label="Szukaj po nazwie lub ID" disabled />
          <Icon name="search" size={14} />
        </span>
        <span className="ads-toolbar__spacer" />
        {sim ? (
          <label className="tt-range">
            <select className="tt-select tt-select--bare" value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label="Zakres dat">
              <option value="all">
                {sim.campaign.days[0]?.date} ~ {sim.campaign.days.at(-1)?.date}
              </option>
              <option value="last3">Ostatnie 3 dni</option>
              <option value="last1">Ostatni dzień</option>
            </select>
            <span className="ads-muted">UTC+01:00</span>
            <Icon name="calendar" size={14} />
          </label>
        ) : (
          <span className="tt-range ads-muted">
            Brak danych <Icon name="calendar" size={14} />
          </span>
        )}
      </div>

      <div className="tt-tabs" role="tablist">
        {(
          [
            ["campaign", "campaign", "Kampania"],
            ["adSet", "adset", "Grupa reklam"],
            ["ad", "ad", "Reklama"],
          ] as const
        ).map(([l, icon, label]) => (
          <button key={l} type="button" role="tab" aria-selected={level === l} className={level === l ? "is-active" : ""} onClick={() => setLevel(l)}>
            <Icon name={icon} size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="tt-toolbar">
        {onCreate && (
          <button type="button" className="tt-btn tt-btn--create" onClick={onCreate}>
            Utwórz
          </button>
        )}
        <button type="button" className="tt-btn tt-btn--grey" disabled={!onEdit} onClick={onEdit}>
          Edytuj <Icon name="chevron" size={12} className="ads-rot90" />
        </button>
        <span className="ads-toolbar__spacer" />
        <span className="tt-btn tt-btn--grey tt-btn--static">Kolumny domyślne</span>
      </div>

      <div className="ads-table-scroll">
        <table className="tt-grid">
          <thead>
            <tr>
              <th className="tt-grid__toggle">Wł./Wył.</th>
              <th className="tt-grid__name">Nazwa</th>
              <th>Stan</th>
              {level !== "ad" && <th className="num">Budżet</th>}
              <th className="num">Koszt całkowity</th>
              <th className="num">CPC (miejsce docelowe)</th>
              <th className="num">CPM</th>
              <th className="num">Wyświetlenia</th>
              <th className="num">Kliknięcia (miejsce docelowe)</th>
              <th className="num">CTR (miejsce docelowe)</th>
              <th className="num">Wyniki</th>
              <th className="num">Koszt na wynik</th>
              <th className="num">Współczynnik wyników</th>
              <th className="num">ROAS (płatności)</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={14} className="ads-table__empty">
                  Nie masz jeszcze kampanii. Kliknij „Utwórz”, żeby zacząć.
                </td>
              </tr>
            )}
            {rows.map((e) => {
              const m = e.result ? sumRange(e.result, range) : null;
              const kind = e.result?.resultKind ?? null;
              const tracked = kind === "conversion" || kind === "value";
              const noPixel = tracked && m && m.tracked === 0 && m.spend > 0;
              const results = m?.results ?? 0;
              const learned = e.result ? e.result.days.slice(-7).reduce((n, d) => n + d.results, 0) : 0;
              return (
                <tr key={e.id} className={!e.on ? "is-off" : ""}>
                  <td className="tt-grid__toggle">
                    <Toggle label={`Włącz/wyłącz: ${e.name}`} on={e.on} disabled onChange={() => {}} />
                  </td>
                  <td className="tt-grid__name">
                    <span className="ads-table__namecell">
                      {e.mediaId && <MediaThumb media={{ kind: "library", id: e.mediaId }} className="tt-grid__thumb" />}
                      <span>
                        <button type="button" className="tt-link tt-link--name" onClick={onEdit} disabled={!onEdit}>
                          {e.name || "—"}
                        </button>
                        <span className="tt-grid__actions">
                          <span>
                            <Icon name="chart" size={12} /> Wyświetl dane
                          </span>
                          {onEdit && (
                            <button type="button" className="tt-link" onClick={onEdit}>
                              <Icon name="pencil" size={12} /> Edytuj
                            </button>
                          )}
                        </span>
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
                        <span className={`ads-status__dot ads-status__dot--${TT_DOT[e.delivery]}`} /> {TT_DELIVERY[e.delivery]}
                        {(e.delivery === "learning" || e.delivery === "learning_limited") && e.kind !== "ad" && e.result && (
                          <InfoTip label="Postęp fazy nauki">
                            <strong>Faza nauki</strong>
                            <span className="ads-learn">
                              <span style={{ width: `${Math.min(100, (learned / platform.bench.learningEvents) * 100)}%` }} />
                            </span>
                            {ttResultLabel(platform, e.result.resultKind, e.event)}: {num(learned)} / {platform.bench.learningEvents}
                            <small>W ostatnich 7 dniach. Grupa reklam wychodzi z fazy nauki po ok. 50 zdarzeniach optymalizacji. Do tego czasu koszty są wyższe i niestabilne; unikaj istotnych zmian (budżet, targetowanie, kreacje).</small>
                          </InfoTip>
                        )}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  {level !== "ad" && <td className="num">{e.budget}</td>}
                  <td className="num">{m ? zl(m.spend) : "—"}</td>
                  <td className="num">{m && m.clicks > 0 ? zl(m.spend / m.clicks) : "—"}</td>
                  <td className="num">{m && m.impressions > 0 ? zl((m.spend / m.impressions) * 1000) : "—"}</td>
                  <td className="num">{m ? num(m.impressions) : "—"}</td>
                  <td className="num">{m ? num(m.clicks) : "—"}</td>
                  <td className="num">{m && m.impressions > 0 ? pct(m.clicks / m.impressions) : "—"}</td>
                  <td className="num">
                    {m ? (
                      <>
                        {noPixel ? "—" : num(results)}
                        <small>{ttResultLabel(platform, kind, e.event)}</small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="num">{m && results > 0 && !noPixel ? zl(m.spend / results) : "—"}</td>
                  <td className="num">{m && m.clicks > 0 && results > 0 && !noPixel ? pct(results / m.clicks) : "—"}</td>
                  <td className="num">{m && m.spend > 0 && m.trackedValue > 0 ? dec(m.trackedValue / m.spend) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
