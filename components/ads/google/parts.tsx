"use client";

import { useState, type ReactNode } from "react";
import { day } from "@/lib/ads/format";
import type { Campaign, Issue } from "@/lib/ads/model";
import { useAdsLang, useTx } from "../i18n";
import { Icon, InfoTip } from "../ui";

/** Kroki kreatora kampanii w sieci wyszukiwania (jak w Google Ads 2025–2026). */
export const STEPS = [{ id: "bidding" }, { id: "settings" }, { id: "aimax" }, { id: "ads" }, { id: "budget" }, { id: "review" }] as const;

export type StepId = (typeof STEPS)[number]["id"];

/** Funkcja t z useTx() (przekład w języku gracza). */
export type T = ReturnType<typeof useTx>;

/** Nazwy kroków kreatora w języku gracza. */
export function stepLabels(t: T): Record<StepId, string> {
  return { bidding: t("Stawki"), settings: t("Ustawienia kampanii"), aimax: t("AI Max"), ads: t("Słowa kluczowe i reklamy"), budget: t("Budżet"), review: t("Sprawdź") };
}

const LOCALE = { pl: "pl-PL", uk: "uk-UA", ru: "ru-RU" } as const;

/** Data „24 lis 2026” z YYYY-MM-DD w języku gracza (po polsku bez zmian: lib/ads/format → day). */
export function useDay(): (iso: string) => string {
  const lang = useAdsLang();
  return (iso: string) => (lang === "pl" ? day(iso) : new Date(`${iso}T00:00:00Z`).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }));
}

/** Do którego kroku należy pole z walidacji. */
export function stepOf(path: string): StepId {
  if (path === "budget") return "budget";
  if (path.startsWith("adSets") || /^google\.(negatives|sitelinks|callouts|snippet|phone)/.test(path)) return "ads";
  if (/^google\.(focus|target|maxCpc|conversionGoals)/.test(path)) return "bidding";
  if (path.startsWith("google.aiMax")) return "aimax";
  if (path.startsWith("google.")) return "settings";
  return "review";
}

/** Pola z walidacji, które leżą w jednej karcie kreatora (kotwica karty = pierwsze pole). */
const CARD: Record<string, string> = {
  target: "focus",
  maxCpc: "focus",
  searchPartners: "display",
  locationMode: "locations",
  audienceMode: "audiences",
  end: "start",
  trackingTemplate: "urlSuffix",
  autoTagging: "urlSuffix",
  callouts: "sitelinks",
  snippet: "sitelinks",
  phone: "sitelinks",
};

/** Kotwica elementu kreatora, do którego przewija link z podsumowania albo z tabeli (id grupy, reklamy albo „google.pole”). */
export const anchor = (target: string) => `gg-target-${target}`;

/** Cel przewinięcia dla ścieżki z walidacji: reklama, grupa reklam albo karta ustawień. */
export function targetOf(path: string, c: Campaign): string | null {
  const m = /^adSets\.(\d+)(?:\.ads\.(\d+))?/.exec(path);
  if (m) {
    const s = c.adSets[Number(m[1])];
    return (m[2] !== undefined ? s?.ads[Number(m[2])]?.id : s?.id) ?? null;
  }
  const field = /^google\.(\w+)/.exec(path)?.[1];
  return field ? `google.${CARD[field] ?? field}` : null;
}

/** Po zmianie kroku przewija do kotwicy (albo na górę strony), gdy React już wyrenderował nowy krok. */
export function reveal(target: string | null) {
  setTimeout(() => {
    const el = target && document.getElementById(anchor(target));
    if (el) el.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }, 0);
}

export function issuesAt(issues: Issue[], path: string, exact = false): Issue[] {
  return issues.filter((i) => (exact ? i.path === path : i.path === path || i.path.startsWith(`${path}.`)));
}

/** Komunikaty walidacji pod polem: błędy na czerwono, ostrzeżenia na pomarańczowo. */
export function Msgs({ issues, path, exact }: { issues: Issue[]; path: string; exact?: boolean }) {
  const list = issuesAt(issues, path, exact);
  const seen = new Set<string>();
  const uniq = list.filter((i) => !seen.has(i.message) && seen.add(i.message));
  if (uniq.length === 0) return null;
  return (
    <>
      {uniq.map((i, k) => (
        <div key={k} className={i.level === "error" ? "gg-err" : "gg-warn"}>
          <Icon name={i.level === "error" ? "error" : "warn"} size={14} /> {i.message}
        </div>
      ))}
    </>
  );
}

/** Karta sekcji kreatora z nagłówkiem, który zwija treść. */
export function Card({ title, sub, tip, children, aside, open: initial = true, id }: { title: string; sub?: string; tip?: ReactNode; children: ReactNode; aside?: ReactNode; open?: boolean; id?: string }) {
  const t = useTx();
  const [open, setOpen] = useState(initial);
  return (
    <section className="gg-card" id={id}>
      <div className="gg-card__head" style={open ? undefined : { borderBottom: 0 }}>
        <span>
          {title} {tip && <InfoTip>{tip}</InfoTip>}
          {sub && (
            <>
              <br />
              <small>{sub}</small>
            </>
          )}
        </span>
        <button type="button" className="ads-iconbtn" aria-expanded={open} aria-label={open ? t("Zwiń: {title}", { title }) : t("Rozwiń: {title}", { title })} onClick={() => setOpen((o) => !o)}>
          <Icon name="chevron" size={18} className={open ? "ads-rot-270" : "ads-rot90"} />
        </button>
      </div>
      {open && <div className={`gg-card__body${aside ? " gg-card__body--split" : ""}`}>{aside ? <><div className="ads-stack">{children}</div><div className="gg-aside">{aside}</div></> : children}</div>}
    </section>
  );
}

/** Pole tekstowe z licznikiem znaków „x / limit”. */
export function Counted({ value, limit, onChange, placeholder, label, error, onBlur, autoFocus }: { value: string; limit: number; onChange: (v: string) => void; placeholder?: string; label: string; error?: boolean; onBlur?: () => void; autoFocus?: boolean }) {
  // Można przekroczyć limit (licznik robi się czerwony), ale nie bez końca: zapis szkicu ma swoje górne granice.
  return (
    <div className="gg-counted">
      <input autoFocus={autoFocus} maxLength={limit * 2} className={`gg-input${error || value.length > limit ? " is-error" : ""}`} value={value} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      <span className="gg-counted__meta">
        <span />
        <span className={value.length > limit ? "is-over" : ""}>
          {value.length} / {limit}
        </span>
      </span>
    </div>
  );
}

export function Money({ value, onChange, label, suffix = "zł", min = 0, max = 100_000 }: { value: number | null; onChange: (v: number | null) => void; label: string; suffix?: string; min?: number; max?: number }) {
  return (
    <span className="gg-row" style={{ gap: 8 }}>
      <input
        className="gg-input gg-input--money"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="0.01"
        aria-label={label}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" || !Number.isFinite(Number(e.target.value)) ? null : Math.min(max, Math.max(0, Number(e.target.value))))}
      />
      <span className="gg-help">{suffix}</span>
    </span>
  );
}
