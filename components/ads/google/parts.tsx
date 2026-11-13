"use client";

import { useState, type ReactNode } from "react";
import type { Issue } from "@/lib/ads/model";
import { Icon, InfoTip } from "../ui";

/** Kroki kreatora kampanii w sieci wyszukiwania (jak w Google Ads 2025–2026). */
export const STEPS = [
  { id: "bidding", label: "Stawki" },
  { id: "settings", label: "Ustawienia kampanii" },
  { id: "aimax", label: "AI Max" },
  { id: "ads", label: "Słowa kluczowe i reklamy" },
  { id: "budget", label: "Budżet" },
  { id: "review", label: "Sprawdź" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

/** Do którego kroku należy pole z walidacji. */
export function stepOf(path: string): StepId {
  if (path === "budget") return "budget";
  if (path.startsWith("adSets") || /^google\.(negatives|sitelinks|callouts|snippet|phone)/.test(path)) return "ads";
  if (/^google\.(focus|target|maxCpc|conversionGoals)/.test(path)) return "bidding";
  if (path.startsWith("google.aiMax")) return "aimax";
  if (path.startsWith("google.")) return "settings";
  return "review";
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
        <button type="button" className="ads-iconbtn" aria-expanded={open} aria-label={open ? `Zwiń: ${title}` : `Rozwiń: ${title}`} onClick={() => setOpen((o) => !o)}>
          <Icon name="chevron" size={18} className={open ? "ads-rot-270" : "ads-rot90"} />
        </button>
      </div>
      {open && <div className={`gg-card__body${aside ? " gg-card__body--split" : ""}`}>{aside ? <><div className="ads-stack">{children}</div><div className="gg-aside">{aside}</div></> : children}</div>}
    </section>
  );
}

/** Pole tekstowe z licznikiem znaków „x / limit”. */
export function Counted({ value, limit, onChange, placeholder, label, error, onBlur, autoFocus }: { value: string; limit: number; onChange: (v: string) => void; placeholder?: string; label: string; error?: boolean; onBlur?: () => void; autoFocus?: boolean }) {
  return (
    <div className="gg-counted">
      <input autoFocus={autoFocus} className={`gg-input${error || value.length > limit ? " is-error" : ""}`} value={value} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      <span className="gg-counted__meta">
        <span />
        <span className={value.length > limit ? "is-over" : ""}>
          {value.length} / {limit}
        </span>
      </span>
    </div>
  );
}

export function Money({ value, onChange, label, suffix = "zł", min = 0 }: { value: number | null; onChange: (v: number | null) => void; label: string; suffix?: string; min?: number }) {
  return (
    <span className="gg-row" style={{ gap: 8 }}>
      <input
        className="gg-input gg-input--money"
        type="number"
        inputMode="decimal"
        min={min}
        step="0.01"
        aria-label={label}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
      />
      <span className="gg-help">{suffix}</span>
    </span>
  );
}
