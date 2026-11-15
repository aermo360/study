"use client";

import { useState, type ReactNode } from "react";
import { duplicateAd, duplicateAdSet, newId } from "@/lib/ads/draft";
import { dec, num, pct, zl } from "@/lib/ads/format";
import type { Budget, Campaign } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import type { Delivery, EntityResult, Metrics, SimResult } from "@/lib/ads/simulate";
import { MediaThumb } from "../creative/CreativeArt";
import { useFmt, useTx } from "../i18n";
import type { Selection } from "../meta/Editor";
import { Icon, InfoTip, Modal, Toggle } from "../ui";
import { TT_COLUMNS, TT_DOT, ttDelivery, ttResultLabel, type Col, type T } from "./labels";
import { Popover, Unavailable, useEscape } from "./menu";

type Level = "campaign" | "adSet" | "ad";
type Range = "all" | "last3" | "last1";
type SortKey = "name" | "status" | Col;

/** Limity szkicu (jak w walidacji zapisu): najwyżej 10 grup reklam w kampanii i 10 reklam w grupie. */
export const MAX_SETS = 10;
export const MAX_ADS = 10;

const COLUMNS = TT_COLUMNS;
const DEFAULT_COLS = COLUMNS.filter((c) => !c.extra).map((c) => c.key);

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

function budgetText(t: T, b: Budget | null): string {
  if (!b || !b.amount) return "—";
  return b.kind === "daily" ? t("Dzienny: {amount}", { amount: zl(b.amount) }) : t("Całkowity: {amount}", { amount: zl(b.amount) });
}

/** JSON z posortowanymi kluczami: porównanie wersji roboczej z opublikowaną niezależnie od kolejności pól. */
function stable(x: unknown): string {
  return JSON.stringify(x, (_, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
}

type Row = {
  id: string;
  name: string;
  on: boolean;
  delivery: Delivery | null;
  budget: string;
  budgetValue: number | null;
  result: EntityResult | null;
  event: string;
  kind: Level;
  sel: Selection;
  mediaId?: string;
  changed: boolean;
};

type Cell = { v: number | null; text: ReactNode };

function cellsOf(t: T, e: Row, range: Range, platform: PlatformDef): Record<Col, Cell> {
  const m = e.result ? sumRange(e.result, range) : null;
  const kind = e.result?.resultKind ?? null;
  const tracked = kind === "conversion" || kind === "value";
  const noPixel = !!(tracked && m && m.tracked === 0 && m.spend > 0);
  const res = m && !noPixel ? m.results : null;
  const v = (x: number | null, f: (n: number) => string): Cell => ({ v: x, text: x === null ? "—" : f(x) });
  return {
    budget: { v: e.budgetValue, text: e.budget },
    spend: v(m ? m.spend : null, zl),
    cpc: v(m && m.clicks > 0 ? m.spend / m.clicks : null, zl),
    cpm: v(m && m.impressions > 0 ? (m.spend / m.impressions) * 1000 : null, zl),
    impressions: v(m ? m.impressions : null, num),
    reach: v(m ? m.reach : null, num),
    frequency: v(m && m.reach > 0 ? m.frequency : null, (n) => dec(n)),
    clicks: v(m ? m.clicks : null, num),
    ctr: v(m && m.impressions > 0 ? m.clicks / m.impressions : null, (n) => pct(n)),
    results: {
      v: res,
      text: m ? (
        <>
          {noPixel ? "—" : num(m.results)}
          <small>{ttResultLabel(t, platform, kind, e.event)}</small>
        </>
      ) : (
        "—"
      ),
    },
    cpr: v(m && res ? m.spend / res : null, zl),
    rate: v(m && m.clicks > 0 && res ? res / m.clicks : null, (n) => pct(n)),
    roas: v(m && m.spend > 0 && m.trackedValue > 0 ? m.trackedValue / m.spend : null, (n) => dec(n)),
  };
}

// ── Operacje zbiorcze na wersji roboczej ─────────────────────────────────────

function setOn(c: Campaign, ids: Set<string>, on: boolean): Campaign {
  return {
    ...c,
    on: ids.has(c.id) ? on : c.on,
    adSets: c.adSets.map((s) => ({ ...s, on: ids.has(s.id) ? on : s.on, ads: s.ads.map((a) => (ids.has(a.id) ? { ...a, on } : a)) })),
  };
}

function duplicate(t: T, c: Campaign, ids: Set<string>, level: Level): Campaign | string {
  if (level === "adSet") {
    if (c.adSets.length + ids.size > MAX_SETS) return t("Kampania może mieć najwyżej {max} grup reklam.", { max: MAX_SETS });
    return { ...c, adSets: c.adSets.flatMap((s) => (ids.has(s.id) ? [s, duplicateAdSet(s, newId)] : [s])) };
  }
  const adSets = c.adSets.map((s) => ({ ...s, ads: s.ads.flatMap((a) => (ids.has(a.id) ? [a, duplicateAd(a, newId)] : [a])) }));
  if (adSets.some((s) => s.ads.length > MAX_ADS)) return t("Grupa reklam może mieć najwyżej {max} reklam.", { max: MAX_ADS });
  return { ...c, adSets };
}

function remove(t: T, c: Campaign, ids: Set<string>, level: Level): Campaign | string {
  if (level === "adSet") {
    const adSets = c.adSets.filter((s) => !ids.has(s.id));
    return adSets.length ? { ...c, adSets } : t("Kampania musi mieć co najmniej jedną grupę reklam. Zostaw jedną albo ją wyłącz.");
  }
  const adSets = c.adSets.map((s) => ({ ...s, ads: s.ads.filter((a) => !ids.has(a.id)) }));
  return adSets.some((s) => s.ads.length === 0) ? t("Każda grupa reklam musi mieć co najmniej jedną reklamę. Zostaw jedną albo ją wyłącz.") : { ...c, adSets };
}

// ── Tabela ───────────────────────────────────────────────────────────────────

/**
 * Tabela kampanii jak w TikTok Ads Manager: zakładki Kampania / Grupa reklam / Reklama, wyszukiwarka, filtr stanu,
 * sortowanie kolumn, wybór kolumn, zaznaczanie wierszy z akcjami zbiorczymi i dane dzienne wiersza.
 * Wiersze to wersja robocza (`campaign`), metryki pochodzą z opublikowanej wersji (`sim`, dopasowanie po id).
 * Bez `onChange` wiersze są tylko do odczytu; bez żadnej akcji (panel prowadzącego) znikają też przyciski i zaznaczanie.
 */
export function TikTokTable({
  campaign: c,
  published,
  sim,
  platform,
  draftOnly,
  onCreate,
  onEdit,
  onChange,
}: {
  campaign: Campaign | null;
  /** Opublikowana wersja (do oznaczenia wierszy ze zmianami czekającymi na publikację). */
  published?: Campaign | null;
  sim: SimResult | null;
  platform: PlatformDef;
  draftOnly: boolean;
  onCreate?: () => void;
  onEdit?: (s: Selection) => void;
  onChange?: (c: Campaign) => void;
}) {
  const t = useTx();
  const fmt = useFmt();
  const [level, setLevel] = useState<Level>("campaign");
  const [range, setRange] = useState<Range>("all");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "on" | "off">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [cols, setCols] = useState<Col[]>(DEFAULT_COLS);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [details, setDetails] = useState<Row | null>(null);

  const rows: Row[] = [];
  if (c && c.objective) {
    const changed = (a: unknown, b: unknown) => !draftOnly && !!published && stable(a) !== stable(b);
    if (level === "campaign") {
      const p = published && published.id === c.id ? { ...published, adSets: [] } : null;
      // Po „Zacznij od nowa” wersja robocza może mieć nowe id: wtedy wyniki starej kampanii do niej nie pasują.
      const r = !draftOnly && sim?.campaign.id === c.id ? sim.campaign : null;
      rows.push({ id: c.id, name: c.name || t("Nowa kampania"), on: c.on, delivery: r?.delivery ?? null, budget: c.campaignBudget ? budgetText(t, c.budget) : t("Bez limitu"), budgetValue: c.campaignBudget ? c.budget?.amount ?? null : null, result: r, event: c.adSets[0]?.event ?? "", kind: "campaign", sel: { level: "campaign" }, changed: changed({ ...c, adSets: [] }, p) });
    } else if (level === "adSet") {
      c.adSets.forEach((s, i) => {
        const r = draftOnly ? null : sim?.adSets.find((x) => x.id === s.id) ?? null;
        const p = published?.adSets.find((x) => x.id === s.id);
        rows.push({ id: s.id, name: s.name, on: s.on, delivery: r?.delivery ?? null, budget: c.campaignBudget ? t("Budżet kampanii") : budgetText(t, s.budget), budgetValue: c.campaignBudget ? null : s.budget?.amount ?? null, result: r, event: s.event, kind: "adSet", sel: { level: "adSet", s: i }, changed: changed({ ...s, ads: [] }, p ? { ...p, ads: [] } : null) });
      });
    } else {
      c.adSets.forEach((s, i) =>
        s.ads.forEach((a, j) => {
          const r = draftOnly ? null : sim?.ads.find((x) => x.id === a.id) ?? null;
          const p = published?.adSets.flatMap((x) => x.ads).find((x) => x.id === a.id) ?? null;
          rows.push({ id: a.id, name: a.name, on: a.on, delivery: r?.delivery ?? null, budget: "—", budgetValue: null, result: r, event: s.event, kind: "ad", sel: { level: "ad", s: i, a: j }, mediaId: a.media[0]?.kind === "library" ? a.media[0].id : undefined, changed: changed(a, p) });
        }),
      );
    }
  }

  const query = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!query || r.name.toLowerCase().includes(query) || r.id.toLowerCase().includes(query)) && (status === "all" || r.on === (status === "on")));
  const cells = new Map(shown.map((r) => [r.id, cellsOf(t, r, range, platform)]));
  if (sort) {
    const val = (r: Row): string | number | null => (sort.key === "name" ? r.name.toLowerCase() : sort.key === "status" ? (r.on ? 1 : 0) : cells.get(r.id)![sort.key].v);
    shown.sort((a, b) => {
      const x = val(a);
      const y = val(b);
      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return (x < y ? -1 : 1) * sort.dir;
    });
  }
  const visibleCols = COLUMNS.filter((col) => cols.includes(col.key) && !(col.key === "budget" && level === "ad"));
  const picked = shown.filter((r) => checked.has(r.id));
  const allPicked = shown.length > 0 && picked.length === shown.length;
  const editable = !!onChange && !!c?.objective;
  const filtered = !!query || status !== "all";
  const readOnly = !onChange && !onEdit && !onCreate;

  const changeLevel = (l: Level) => {
    setLevel(l);
    setChecked(new Set());
    setNote(null);
    if (sort?.key === "budget" && l === "ad") setSort(null);
  };
  const commit = (next: Campaign | string, done?: string) => {
    if (typeof next === "string") return setNote({ kind: "error", text: next });
    onChange?.(next);
    setChecked(new Set());
    setNote(!draftOnly ? { kind: "info", text: (done ? `${done} ` : "") + t("Zmiana trafiła do wersji roboczej. Wyniki w tabeli dotyczą opublikowanej wersji: opublikuj ponownie, żeby zobaczyć efekt.") } : done ? { kind: "info", text: done } : null);
  };
  const ids = () => new Set(picked.map((r) => r.id));
  const many = (n: number) =>
    level === "campaign"
      ? fmt.plural(n, "{n} kampanię", "{n} kampanie", "{n} kampanii")
      : level === "adSet"
        ? fmt.plural(n, "{n} grupę reklam", "{n} grupy reklam", "{n} grup reklam")
        : fmt.plural(n, "{n} reklamę", "{n} reklamy", "{n} reklam");
  const sortBy = (key: SortKey) => setSort((s) => (s?.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" ? 1 : -1 }));
  const th = (key: SortKey, label: string, className?: string) => (
    <th key={key} className={className} aria-sort={sort?.key === key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      <button type="button" className={`tt-sort${sort?.key === key ? " is-on" : ""}`} onClick={() => sortBy(key)} title={t("Sortuj: {label}", { label })}>
        {label}
        <span className="tt-sort__arrow" aria-hidden>
          {sort?.key === key ? (sort.dir === 1 ? "▲" : "▼") : "↕"}
        </span>
      </button>
    </th>
  );

  return (
    <div className="tt-table">
      <div className="tt-filters">
        <Popover
          label={t("Filtry")}
          button={
            <>
              <Icon name="plus" size={14} /> {t("Filtry")}{status !== "all" && <span className="tt-badge">1</span>}
            </>
          }
        >
          {(close) => (
            <div className="tt-pop__body" role="radiogroup" aria-label={t("Stan")}>
              <strong>{t("Stan (Wł./Wył.)")}</strong>
              {(
                [
                  ["all", t("Wszystkie")],
                  ["on", t("Tylko włączone")],
                  ["off", t("Tylko wyłączone")],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="tt-pop__opt">
                  <input type="radio" name="tt-status" checked={status === v} onChange={() => (setStatus(v), close())} /> {l}
                </label>
              ))}
            </div>
          )}
        </Popover>
        {status !== "all" && (
          <span className="tt-chip">
            {status === "on" ? t("Stan: włączone") : t("Stan: wyłączone")}
            <button type="button" className="tt-chip__x" aria-label={t("Usuń filtr stanu")} onClick={() => setStatus("all")}>
              <Icon name="close" size={11} />
            </button>
          </span>
        )}
        <span className="tt-search">
          <input className="tt-input" placeholder={t("Szukaj po nazwie lub ID")} aria-label={t("Szukaj po nazwie lub ID")} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} />
          {q ? (
            <button type="button" className="tt-chip__x" aria-label={t("Wyczyść wyszukiwanie")} onClick={() => setQ("")}>
              <Icon name="close" size={12} />
            </button>
          ) : (
            <Icon name="search" size={14} />
          )}
        </span>
        <span className="ads-toolbar__spacer" />
        {sim ? (
          <label className="tt-range">
            <Icon name="calendar" size={14} />
            <select className="tt-select tt-select--bare" value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label={t("Zakres dat")}>
              <option value="all">
                {sim.campaign.days[0]?.date} ~ {sim.campaign.days.at(-1)?.date} {t("(wszystkie {n} dni)", { n: sim.days })}
              </option>
              <option value="last3">{t("Ostatnie 3 dni")}</option>
              <option value="last1">{t("Ostatni dzień ({date})", { date: sim.campaign.days.at(-1)?.date ?? "" })}</option>
            </select>
            <span className="ads-muted">UTC+01:00</span>
          </label>
        ) : (
          <Unavailable className="tt-range" align="right" why={t("Zakres dat zadziała po publikacji: symulator pokaże wtedy wyniki z 7 dni.")}>
            <Icon name="calendar" size={14} /> {t("Brak danych")}
          </Unavailable>
        )}
      </div>

      <div className="tt-tabs" role="tablist">
        {(
          [
            ["campaign", "campaign", t("Kampania")],
            ["adSet", "adset", t("Grupa reklam")],
            ["ad", "ad", t("Reklama")],
          ] as const
        ).map(([l, icon, label]) => (
          <button key={l} type="button" role="tab" aria-selected={level === l} className={level === l ? "is-active" : ""} onClick={() => changeLevel(l)}>
            <Icon name={icon} size={14} /> {label}
            {c?.objective && l !== "campaign" && <span className="tt-tabs__count">{l === "adSet" ? c.adSets.length : c.adSets.reduce((n, s) => n + s.ads.length, 0)}</span>}
          </button>
        ))}
      </div>

      <div className="tt-toolbar">
        {picked.length > 0 && editable ? (
          <>
            <strong className="tt-toolbar__count">{t("Zaznaczono: {items}", { items: many(picked.length) })}</strong>
            <button type="button" className="tt-btn tt-btn--grey" onClick={() => commit(setOn(c!, ids(), true))}>
              {t("Włącz")}
            </button>
            <button type="button" className="tt-btn tt-btn--grey" onClick={() => commit(setOn(c!, ids(), false))}>
              {t("Wyłącz")}
            </button>
            {picked.length === 1 && onEdit && (
              <button type="button" className="tt-btn tt-btn--grey" onClick={() => onEdit(picked[0].sel)}>
                <Icon name="pencil" size={14} /> {t("Edytuj")}
              </button>
            )}
            {level === "campaign" ? (
              <>
                <Unavailable className="tt-btn tt-btn--grey" why={t("W zadaniu pracujesz na jednej kampanii. Duplikuj grupy reklam albo reklamy na pozostałych zakładkach.")}>
                  <Icon name="copy" size={14} /> {t("Duplikuj")}
                </Unavailable>
                <Unavailable className="tt-btn tt-btn--grey" why={t("Kampanii nie usuwasz: żeby zacząć od zera, użyj „Zacznij od nowa” na górnym pasku. Żeby wstrzymać emisję, wyłącz kampanię.")}>
                  <Icon name="trash" size={14} /> {t("Usuń")}
                </Unavailable>
              </>
            ) : (
              <>
                <button type="button" className="tt-btn tt-btn--grey" onClick={() => commit(duplicate(t, c!, ids(), level), t("Zduplikowano: {items}.", { items: many(picked.length) }))}>
                  <Icon name="copy" size={14} /> {t("Duplikuj")}
                </button>
                <button
                  type="button"
                  className="tt-btn tt-btn--grey"
                  onClick={() => window.confirm(t("Usunąć {items} z wersji roboczej?", { items: many(picked.length) })) && commit(remove(t, c!, ids(), level), t("Usunięto: {items}.", { items: many(picked.length) }))}
                >
                  <Icon name="trash" size={14} /> {t("Usuń")}
                </button>
              </>
            )}
            <button type="button" className="tt-link" onClick={() => setChecked(new Set())}>
              {t("Odznacz wszystko")}
            </button>
          </>
        ) : readOnly ? null : (
          <>
            {onCreate && (
              <button type="button" className="tt-btn tt-btn--create" onClick={onCreate}>
                <Icon name="plus" size={14} /> {t("Utwórz")}
              </button>
            )}
            {onEdit ? (
              <button type="button" className="tt-btn tt-btn--grey" onClick={() => onEdit({ level: "campaign" })}>
                <Icon name="pencil" size={14} /> {t("Edytuj")}
              </button>
            ) : (
              <Unavailable className="tt-btn tt-btn--grey" why={c?.objective ? t("Wersja robocza nie ma celu reklamowego: kliknij „Utwórz”, żeby zacząć nową kampanię.") : t("Najpierw utwórz kampanię przyciskiem „Utwórz”.")}>
                <Icon name="pencil" size={14} /> {t("Edytuj")}
              </Unavailable>
            )}
            {editable && <span className="ads-muted tt-toolbar__hint">{t("Zaznacz wiersze, żeby je włączyć, wyłączyć, zduplikować albo usunąć.")}</span>}
          </>
        )}
        <span className="ads-toolbar__spacer" />
        <Popover label={t("Kolumny")} align="right" button={<>{stable(cols) === stable(DEFAULT_COLS) ? t("Kolumny: domyślne") : t("Kolumny: własne")}</>}>
          {() => (
            <div className="tt-pop__body">
              <strong>{t("Pokaż kolumny")}</strong>
              {COLUMNS.map((col) => (
                <label key={col.key} className="tt-pop__opt">
                  <input type="checkbox" checked={cols.includes(col.key)} onChange={(e) => setCols(e.target.checked ? COLUMNS.map((x) => x.key).filter((k) => k === col.key || cols.includes(k)) : cols.filter((k) => k !== col.key))} /> {t(col.label)}
                </label>
              ))}
              <button type="button" className="tt-link" onClick={() => setCols(DEFAULT_COLS)}>
                {t("Przywróć domyślne")}
              </button>
            </div>
          )}
        </Popover>
      </div>
      {note && (
        <p className={`tt-note tt-note--${note.kind}`} role="status">
          {note.text}
          <button type="button" className="tt-chip__x" aria-label={t("Zamknij komunikat")} onClick={() => setNote(null)}>
            <Icon name="close" size={12} />
          </button>
        </p>
      )}

      <div className="ads-table-scroll">
        <table className="tt-grid">
          <thead>
            <tr>
              {!readOnly && (
                <th className="tt-grid__check">
                  <input type="checkbox" className="tt-rowcheck" aria-label={t("Zaznacz wszystkie wiersze")} checked={allPicked} disabled={!editable || shown.length === 0} onChange={() => setChecked(allPicked ? new Set() : new Set(shown.map((r) => r.id)))} />
                </th>
              )}
              {th("status", t("Wł./Wył."), "tt-grid__toggle")}
              {th("name", t("Nazwa"), "tt-grid__name")}
              <th>{t("Stan")}</th>
              {visibleCols.map((col) => th(col.key, t(col.label), "num"))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={(readOnly ? 3 : 4) + visibleCols.length} className="ads-table__empty">
                  {rows.length === 0 ? (
                    readOnly ? t("Brak kampanii.") : t("Nie masz jeszcze kampanii. Kliknij „Utwórz”, żeby zacząć.")
                  ) : (
                    <>
                      {t("Nic nie pasuje do wyszukiwania i filtrów.")}{" "}
                      {filtered && (
                        <button type="button" className="tt-link" onClick={() => (setQ(""), setStatus("all"))}>
                          {t("Wyczyść filtry")}
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            )}
            {shown.map((e) => {
              const cs = cells.get(e.id)!;
              const learned = e.result ? e.result.days.slice(-7).reduce((n, d) => n + d.results, 0) : 0;
              return (
                <tr key={e.id} className={`${!e.on ? "is-off" : ""}${checked.has(e.id) ? " is-picked" : ""}`}>
                  {!readOnly && (
                    <td className="tt-grid__check">
                      <input
                        type="checkbox"
                        className="tt-rowcheck"
                        aria-label={t("Zaznacz: {name}", { name: e.name })}
                        checked={checked.has(e.id)}
                        disabled={!editable}
                        onChange={(ev) => {
                          const next = new Set(checked);
                          if (ev.target.checked) next.add(e.id);
                          else next.delete(e.id);
                          setChecked(next);
                        }}
                      />
                    </td>
                  )}
                  <td className="tt-grid__toggle">
                    <Toggle label={t("Włącz/wyłącz: {name}", { name: e.name })} on={e.on} disabled={!editable} onChange={(on) => commit(setOn(c!, new Set([e.id]), on))} />
                  </td>
                  <td className="tt-grid__name">
                    <span className="ads-table__namecell">
                      {e.mediaId && <MediaThumb media={{ kind: "library", id: e.mediaId }} className="tt-grid__thumb" />}
                      <span>
                        {onEdit ? (
                          <button type="button" className="tt-link tt-link--name" onClick={() => onEdit(e.sel)}>
                            {e.name || "—"}
                          </button>
                        ) : (
                          <span className="tt-link--name">{e.name || "—"}</span>
                        )}
                        <span className="tt-grid__actions">
                          {e.result ? (
                            <button type="button" className="tt-link" onClick={() => setDetails(e)}>
                              <Icon name="chart" size={12} /> {t("Wyświetl dane")}
                            </button>
                          ) : (
                            <Unavailable className="tt-link" why={draftOnly ? t("Dane pojawią się po publikacji kampanii.") : t("Ten element nie był jeszcze opublikowany, więc nie ma danych.")}>
                              <Icon name="chart" size={12} /> {t("Wyświetl dane")}
                            </Unavailable>
                          )}
                          {onEdit && (
                            <button type="button" className="tt-link" onClick={() => onEdit(e.sel)}>
                              <Icon name="pencil" size={12} /> {t("Edytuj")}
                            </button>
                          )}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td>
                    {e.delivery ? (
                      <span className="ads-status">
                        <span className={`ads-status__dot ads-status__dot--${TT_DOT[e.delivery]}`} /> {ttDelivery(t, e.delivery)}
                        {(e.delivery === "learning" || e.delivery === "learning_limited") && e.kind !== "ad" && e.result && (
                          <InfoTip label={t("Postęp fazy nauki")}>
                            <strong>{t("Faza nauki")}</strong>
                            <span className="ads-learn">
                              <span style={{ width: `${Math.min(100, (learned / platform.bench.learningEvents) * 100)}%` }} />
                            </span>
                            {ttResultLabel(t, platform, e.result.resultKind, e.event)}: {num(learned)} / {platform.bench.learningEvents}
                            <small>{t("W ostatnich 7 dniach. Grupa reklam wychodzi z fazy nauki po ok. 50 zdarzeniach optymalizacji. Do tego czasu koszty są wyższe i niestabilne; unikaj istotnych zmian (budżet, targetowanie, kreacje).")}</small>
                          </InfoTip>
                        )}
                      </span>
                    ) : (
                      <span className="ads-status">
                        <span className="ads-status__dot ads-status__dot--grey" /> {t("Wersja robocza")}
                      </span>
                    )}
                    {e.changed && <small className="tt-grid__changed">{t("Zmiany czekają na publikację")}</small>}
                  </td>
                  {visibleCols.map((col) => (
                    <td key={col.key} className="num">
                      {cs[col.key].text}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {details?.result && <DayData row={details} result={details.result} platform={platform} onClose={() => setDetails(null)} />}
    </div>
  );
}

/** „Wyświetl dane”: wyniki wiersza dzień po dniu. */
function DayData({ row, result, platform, onClose }: { row: Row; result: EntityResult; platform: PlatformDef; onClose: () => void }) {
  const t = useTx();
  useEscape(true, onClose);
  return (
    <Modal wide title={t("Dane: {name}", { name: row.name })} onClose={onClose}>
      <div className="ads-table-scroll">
        <table className="tt-grid tt-grid--compact">
          <thead>
            <tr>
              <th>{t("Dzień")}</th>
              <th>{t("Data")}</th>
              <th className="num">{t("Koszt")}</th>
              <th className="num">{t("Wyświetlenia")}</th>
              <th className="num">{t("Kliknięcia")}</th>
              <th className="num">CTR</th>
              <th className="num">{ttResultLabel(t, platform, result.resultKind, row.event)}</th>
              <th className="num">{t("Koszt na wynik")}</th>
            </tr>
          </thead>
          <tbody>
            {result.days.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{d.date}</td>
                <td className="num">{zl(d.spend)}</td>
                <td className="num">{num(d.impressions)}</td>
                <td className="num">{num(d.clicks)}</td>
                <td className="num">{d.impressions > 0 ? pct(d.clicks / d.impressions) : "—"}</td>
                <td className="num">{num(d.results)}</td>
                <td className="num">{d.results >= 1 ? zl(d.spend / d.results) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ads-muted">{t("Wyniki opublikowanej wersji. Kolumna wyników liczy to, pod co optymalizuje grupa reklam.")}</p>
    </Modal>
  );
}
