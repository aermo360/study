"use client";

import { useState, type ReactNode } from "react";
import { num, pct, zl } from "@/lib/ads/format";
import type { Budget, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import type { Delivery, EntityResult, Metrics, SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { useFmt, useTx } from "../i18n";
import type { Selection } from "../meta/Editor";
import { Icon, InfoTip, Toggle, Unavailable } from "../ui";
import { LI_COLUMNS, LI_DELIVERY, LI_DOT, liDeliveryHelp, liResultLabel } from "./labels";

type Level = "campaign" | "adSet" | "ad";
type Range = "all" | "last3" | "last1";

/** Limity szkicu (jak w walidacji zapisu): najwyżej 10 grup reklam w kampanii i 10 reklam w grupie. */
export const LI_MAX_SETS = 10;
export const LI_MAX_ADS = 10;

type Row = { id: string; name: string; on: boolean; delivery: Delivery | null; budget: string; result: EntityResult | null; event: string; kind: Level; sel: Selection; mediaId?: string };

function sumRange(e: EntityResult, range: Range): Metrics {
  const rows = range === "all" ? e.days : e.days.slice(range === "last3" ? -3 : -1);
  const zero: Metrics = { spend: 0, impressions: 0, reach: 0, clicks: 0, lpv: 0, outcomes: 0, revenue: 0, tracked: 0, trackedValue: 0, results: 0 };
  return rows.reduce<Metrics>(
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
}

function budgetText(t: (s: string) => string, b: Budget | null): string {
  if (!b || !b.amount) return "—";
  return `${zl(b.amount)} ${b.kind === "daily" ? t("dziennie") : t("łącznie")}`;
}

function setOn(c: Campaign, id: string, on: boolean): Campaign {
  return {
    ...c,
    on: c.id === id ? on : c.on,
    adSets: c.adSets.map((s) => ({ ...s, on: s.id === id ? on : s.on, ads: s.ads.map((a) => (a.id === id ? { ...a, on } : a)) })),
  };
}

/**
 * Tabela jak w Menedżerze kampanii LinkedIn: zakładki Kampanie / Grupy reklam / Reklamy, wyszukiwarka, filtr stanu,
 * zakres dat, włącznik w wierszu i link do edycji. Wiersze to wersja robocza, metryki z opublikowanej (`sim`).
 * Bez `onChange` i `onEdit` (panel prowadzącego) tabela jest tylko do odczytu.
 */
export function LinkedInTable({
  campaign: c,
  sim,
  platform,
  draftOnly,
  onCreate,
  onEdit,
  onChange,
}: {
  campaign: Campaign | null;
  sim: SimResult | null;
  platform: PlatformDef;
  draftOnly: boolean;
  onCreate?: () => void;
  onEdit?: (s: Selection) => void;
  onChange?: (c: Campaign) => void;
}) {
  const [level, setLevel] = useState<Level>("campaign");
  const [range, setRange] = useState<Range>("all");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "on" | "off">("all");
  const [note, setNote] = useState("");
  const t = useTx();
  const fmt = useFmt();

  const rows: Row[] = [];
  if (c && c.objective) {
    if (level === "campaign") {
      const r = !draftOnly && sim?.campaign.id === c.id ? sim.campaign : null;
      rows.push({ id: c.id, name: c.name || t("Nowa kampania"), on: c.on, delivery: r?.delivery ?? null, budget: c.campaignBudget ? budgetText(t, c.budget) : t("Budżety grup reklam"), result: r, event: c.adSets[0]?.event ?? "", kind: "campaign", sel: { level: "campaign" } });
    } else if (level === "adSet") {
      c.adSets.forEach((s, i) => {
        const r = draftOnly ? null : sim?.adSets.find((x) => x.id === s.id) ?? null;
        rows.push({ id: s.id, name: s.name, on: s.on, delivery: r?.delivery ?? null, budget: c.campaignBudget ? t("Budżet kampanii") : budgetText(t, s.budget), result: r, event: s.event, kind: "adSet", sel: { level: "adSet", s: i } });
      });
    } else {
      c.adSets.forEach((s, i) =>
        s.ads.forEach((a, j) => {
          const r = draftOnly ? null : sim?.ads.find((x) => x.id === a.id) ?? null;
          rows.push({ id: a.id, name: a.name, on: a.on, delivery: r?.delivery ?? null, budget: "—", result: r, event: s.event, kind: "ad", sel: { level: "ad", s: i, a: j }, mediaId: a.media[0]?.kind === "library" ? a.media[0].id : undefined });
        }),
      );
    }
  }
  const query = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!query || r.name.toLowerCase().includes(query)) && (status === "all" || r.on === (status === "on")));
  const editable = !!onChange && !!c?.objective;
  const readOnly = !onChange && !onEdit && !onCreate;
  const leadish = !!c && c.adSets.some((s) => s.conversionLocation === "lead_form");
  const cols = LI_COLUMNS.filter((col) => !(col.key === "budget" && level === "ad") && (col.key !== "leadrate" || leadish));

  const cells = (e: Row): Record<string, ReactNode> => {
    const m = e.result ? sumRange(e.result, range) : null;
    const kind = e.result?.resultKind ?? null;
    const tracked = kind === "conversion" || kind === "value";
    const noPixel = !!(tracked && m && m.tracked === 0 && m.spend > 0);
    const res = m && !noPixel ? m.results : null;
    const v = (x: number | null, f: (n: number) => string) => (x === null ? "—" : f(x));
    return {
      budget: e.budget,
      spend: v(m ? m.spend : null, zl),
      impressions: v(m ? m.impressions : null, num),
      ecpm: v(m && m.impressions > 0 ? (m.spend / m.impressions) * 1000 : null, zl),
      clicks: v(m ? m.clicks : null, num),
      ctr: v(m && m.impressions > 0 ? m.clicks / m.impressions : null, (n) => pct(n)),
      ecpc: v(m && m.clicks > 0 ? m.spend / m.clicks : null, zl),
      results: m ? (
        <>
          {noPixel ? "—" : num(m.results)}
          <small>{t(liResultLabel(platform, kind, e.event))}</small>
        </>
      ) : (
        "—"
      ),
      cpr: v(m && res ? m.spend / res : null, zl),
      leadrate: v(kind === "lead" && m && m.clicks > 0 ? m.results / m.clicks : null, (n) => pct(n)),
    };
  };

  return (
    <div className="rd-table li-table">
      <div className="rd-tabs" role="tablist" aria-label={t("Poziom")}>
        {(
          [
            ["campaign", "campaign", "Kampanie"],
            ["adSet", "adset", "Grupy reklam"],
            ["ad", "ad", "Reklamy"],
          ] as const
        ).map(([l, icon, label]) => (
          <button key={l} type="button" role="tab" aria-selected={level === l} className={level === l ? "is-active" : ""} onClick={() => (setLevel(l), setNote(""))}>
            <Icon name={icon} size={14} /> {t(label)}
            {c?.objective && l !== "campaign" && <span className="rd-count">{l === "adSet" ? c.adSets.length : c.adSets.reduce((n, s) => n + s.ads.length, 0)}</span>}
          </button>
        ))}
      </div>
      <div className="rd-toolbar">
        {!readOnly &&
          (onCreate ? (
            <button type="button" className="rd-btn rd-btn--primary" onClick={onCreate}>
              <Icon name="plus" size={14} /> {t("Utwórz")}
            </button>
          ) : (
            <Unavailable className="rd-btn rd-btn--primary" why={t("W zadaniu pracujesz na jednej kampanii. Żeby zacząć od zera, użyj „Zacznij od nowa” na górnym pasku.")}>
              <Icon name="plus" size={14} /> {t("Utwórz")}
            </Unavailable>
          ))}
        {!readOnly &&
          (onEdit ? (
            <button type="button" className="rd-btn rd-btn--ghost" onClick={() => onEdit({ level: "campaign" })}>
              <Icon name="pencil" size={14} /> {t("Edytuj")}
            </button>
          ) : (
            <Unavailable className="rd-btn rd-btn--ghost" why={t("Najpierw utwórz kampanię przyciskiem „Utwórz”.")}>
              <Icon name="pencil" size={14} /> {t("Edytuj")}
            </Unavailable>
          ))}
        <span className="rd-search">
          <Icon name="search" size={14} />
          <input className="rd-input rd-input--bare" placeholder={t("Szukaj po nazwie")} aria-label={t("Szukaj po nazwie")} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} />
        </span>
        <select className="rd-select" aria-label={t("Stan")} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="all">{t("Wszystkie stany")}</option>
          <option value="on">{t("Włączone")}</option>
          <option value="off">{t("Wstrzymane")}</option>
        </select>
        <span className="ads-toolbar__spacer" />
        {sim ? (
          <label className="rd-range">
            <Icon name="calendar" size={14} />
            <select className="rd-select rd-select--bare" value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label={t("Zakres dat")}>
              <option value="all">
                {sim.campaign.days[0]?.date} – {sim.campaign.days.at(-1)?.date} ({fmt.plural(sim.days, "{n} dzień", "{n} dni", "{n} dni")})
              </option>
              <option value="last3">{t("Ostatnie 3 dni")}</option>
              <option value="last1">{t("Ostatni dzień ({date})", { date: sim.campaign.days.at(-1)?.date ?? "" })}</option>
            </select>
          </label>
        ) : (
          <Unavailable className="rd-range" why={t("Zakres dat zadziała po publikacji: symulator pokaże wtedy wyniki z 7 dni.")}>
            <Icon name="calendar" size={14} /> {t("Brak danych")}
          </Unavailable>
        )}
      </div>
      {note && (
        <p className="rd-note" role="status">
          {note}
        </p>
      )}
      <div className="ads-table-scroll">
        <table className="rd-grid">
          <thead>
            <tr>
              <th className="rd-grid__toggle">{t("Wł./wył.")}</th>
              <th className="rd-grid__name">{t("Nazwa")}</th>
              <th>{t("Stan")}</th>
              {cols.map((col) => (
                <th key={col.key} className="num">
                  <span className="rd-th">
                    {t(col.label)}
                    {col.tip && <InfoTip label={t("Co to jest {name}?", { name: t(col.label) })}>{t(col.tip)}</InfoTip>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={3 + cols.length} className="ads-table__empty">
                  {rows.length === 0 ? (readOnly ? t("Brak kampanii.") : t("Nie masz jeszcze kampanii. Kliknij „Utwórz”, żeby zacząć.")) : t("Nic nie pasuje do wyszukiwania i filtra statusu.")}
                </td>
              </tr>
            )}
            {shown.map((e) => {
              const cs = cells(e);
              return (
                <tr key={e.id} className={e.on ? "" : "is-off"}>
                  <td className="rd-grid__toggle">
                    <Toggle
                      label={t("Włącz/wyłącz: {name}", { name: e.name })}
                      on={e.on}
                      disabled={!editable}
                      onChange={(on) => {
                        onChange?.(setOn(c!, e.id, on));
                        setNote(draftOnly ? "" : t("Zmiana trafiła do wersji roboczej. Wyniki w tabeli dotyczą opublikowanej wersji: opublikuj ponownie, żeby zobaczyć efekt."));
                      }}
                    />
                  </td>
                  <td className="rd-grid__name">
                    <span className="ads-table__namecell">
                      {e.mediaId && <MediaThumb media={{ kind: "library", id: e.mediaId }} className="ads-table__thumb" />}
                      <span>
                        {onEdit ? (
                          <button type="button" className="rd-link rd-link--name" onClick={() => onEdit(e.sel)}>
                            {e.name || "—"}
                          </button>
                        ) : (
                          <strong>{e.name || "—"}</strong>
                        )}
                      </span>
                    </span>
                  </td>
                  <td>
                    {e.delivery ? (
                      <span className="ads-status">
                        <span className={`ads-status__dot ads-status__dot--${LI_DOT[e.delivery]}`} /> {t(LI_DELIVERY[e.delivery])}
                        <InfoTip label={t("Co znaczy ten status?")}>{liDeliveryHelp(t, e.delivery)}</InfoTip>
                      </span>
                    ) : (
                      <span className="ads-status">
                        <span className="ads-status__dot ads-status__dot--grey" /> {t("Wersja robocza")}
                      </span>
                    )}
                  </td>
                  {cols.map((col) => (
                    <td key={col.key} className="num">
                      {cs[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
