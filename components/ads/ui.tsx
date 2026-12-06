"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { short } from "@/lib/ads/format";
import { useTx } from "./i18n";

/** Proste kontrolki w stylu menedżerów reklam (klasy w app/gra/ads.css, zakres .ads-root). */

/** Skrót dużych liczb („1,2 mln”, „340 tys.”) z jednostką w języku gracza. */
export function useShort(): (n: number) => string {
  const t = useTx();
  return (n: number) => short(n).replace(/ mln$/, ` ${t("mln")}`).replace(/ tys\.$/, ` ${t("tys.")}`);
}

type IconName =
  | "campaign"
  | "adset"
  | "ad"
  | "chevron"
  | "check"
  | "warn"
  | "error"
  | "info"
  | "close"
  | "search"
  | "plus"
  | "copy"
  | "trash"
  | "home"
  | "chart"
  | "people"
  | "gear"
  | "brief"
  | "back"
  | "pencil"
  | "swap"
  | "calendar"
  | "done"
  | "spark"
  | "phone"
  | "pin"
  | "megaphone"
  | "goal"
  | "tools"
  | "billing"
  | "tag"
  | "lead"
  | "cursor"
  | "link"
  | "menu";

const PATHS: Record<IconName, string> = {
  campaign: "M3 6h6l2 2h10v11H3z",
  adset: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  ad: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4",
  chevron: "M9 6l6 6-6 6",
  check: "M5 12l5 5 9-10",
  warn: "M12 3l10 18H2zM12 10v5M12 18v.5",
  error: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v6M12 16v.5",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 11v6M12 7.5v.5",
  close: "M6 6l12 12M18 6L6 18",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L21 21",
  plus: "M12 5v14M5 12h14",
  copy: "M8 8h11v11H8zM5 5h11v3M5 5v11h3",
  trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
  people: "M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8M2 21c0-4 3-7 7-7s7 3 7 7M17 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-6",
  gear: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  brief: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7M9 8h3",
  back: "M15 6l-6 6 6 6",
  pencil: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  swap: "M4 8h13l-3-3M20 16H7l3 3",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  done: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 12l3 3 5-6",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  pin: "M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7",
  megaphone: "M3 10v4h3l7 4V6L6 10zM16 9a3 3 0 0 1 0 6M19 7a6 6 0 0 1 0 10",
  goal: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8",
  tools: "M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 1-2-2M4 4l5 5",
  billing: "M3 6h18v12H3zM3 10h18M7 15h4",
  tag: "M3 12V4h8l10 10-8 8zM7.5 7.5v.5",
  lead: "M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8M2 21c0-4 3-7 7-7s7 3 7 7M18 8v6M15 11h6",
  cursor: "M5 3l14 7-6 2-2 6zM13 13l6 6",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  menu: "M4 6h16M4 12h16M4 18h16",
};

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`ads-toggle${on ? " is-on" : ""}`} disabled={disabled} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

/** Ikonka „i”: wyjaśnienie pojęcia po polsku (główna warstwa nauki w symulatorze). */
export function InfoTip({ children, label }: { children: ReactNode; label?: string }) {
  const t = useTx();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="ads-tip" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button type="button" className="ads-tip__btn" aria-label={label ?? t("Co to znaczy?")} aria-describedby={open ? id : undefined} onClick={() => setOpen((o) => !o)} onBlur={() => setOpen(false)}>
        <Icon name="info" size={14} />
      </button>
      {open && (
        <span role="tooltip" id={id} className="ads-tip__box">
          {children}
        </span>
      )}
    </span>
  );
}

/** Plakietka „Advantage+ włączone” jak w kreatorze Meta. */
export function AdvantagePill({ on = true }: { on?: boolean }) {
  const t = useTx();
  return on ? (
    <span className="ads-adv">
      <Icon name="spark" size={12} /> {t("Advantage+ włączone")}
    </span>
  ) : (
    <span className="ads-adv ads-adv--off">{t("Advantage+ wyłączone")}</span>
  );
}

export function Section({ title, tip, children, id, aside, done }: { title: string; tip?: ReactNode; children: ReactNode; id?: string; aside?: ReactNode; done?: boolean }) {
  return (
    <section className="ads-section" id={id}>
      <header className="ads-section__head">
        <h3>
          {done !== undefined && <Icon name="done" size={18} className={`ads-done${done ? " is-done" : ""}`} />}
          {title}
          {tip && <InfoTip>{tip}</InfoTip>}
        </h3>
        {aside}
      </header>
      <div className="ads-section__body">{children}</div>
    </section>
  );
}

export function Field({ label, tip, children, error, warning, hint }: { label: string; tip?: ReactNode; children: ReactNode; error?: string; warning?: string; hint?: ReactNode }) {
  return (
    <div className={`ads-field${error ? " has-error" : ""}`}>
      <div className="ads-field__label">
        <span>{label}</span>
        {tip && <InfoTip>{tip}</InfoTip>}
      </div>
      {children}
      {hint && <div className="ads-field__hint">{hint}</div>}
      {error && (
        <div className="ads-field__msg ads-field__msg--error">
          <Icon name="error" size={14} /> {error}
        </div>
      )}
      {warning && !error && (
        <div className="ads-field__msg ads-field__msg--warn">
          <Icon name="warn" size={14} /> {warning}
        </div>
      )}
    </div>
  );
}

export function Counter({ value, limit }: { value: string; limit: number }) {
  return <span className={`ads-counter${value.length > limit ? " is-over" : ""}`}>{value.length}/{limit}</span>;
}

export function Radio({ name, checked, onChange, label, help, disabled }: { name: string; checked: boolean; onChange: () => void; label: string; help?: string; disabled?: boolean }) {
  return (
    <label className={`ads-radio${checked ? " is-checked" : ""}${disabled ? " is-disabled" : ""}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} />
      <span className="ads-radio__dot" />
      <span>
        <span className="ads-radio__label">{label}</span>
        {help && <span className="ads-radio__help">{help}</span>}
      </span>
    </label>
  );
}

export function Check({ checked, onChange, label, help, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string; disabled?: boolean }) {
  return (
    <label className={`ads-check${checked ? " is-checked" : ""}${disabled ? " is-disabled" : ""}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="ads-check__box">{checked && <Icon name="check" size={12} />}</span>
      <span>
        <span className="ads-radio__label">{label}</span>
        {help && <span className="ads-radio__help">{help}</span>}
      </span>
    </label>
  );
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const t = useTx();
  return (
    <div className="ads-modal" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="ads-modal__backdrop" onClick={onClose} />
      <div className={`ads-modal__card${wide ? " is-wide" : ""}`}>
        <header className="ads-modal__head">
          <h2>{title}</h2>
          <button type="button" className="ads-iconbtn" aria-label={t("Zamknij")} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="ads-modal__body">{children}</div>
        {footer && <footer className="ads-modal__foot">{footer}</footer>}
      </div>
    </div>
  );
}

/**
 * Element poza zakresem symulatora: wygląda na wyłączony, a kliknięcie (także dotykiem, na projektorze)
 * pokazuje krótkie wyjaśnienie zamiast niczego.
 */
export function Unavailable({ why, label, className = "", side, children }: { why: ReactNode; label?: string; className?: string; side?: "right"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    // Safari nie daje fokusu przyciskom po kliknięciu, więc samo onBlur nie wystarczy.
    const down = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);
  return (
    <span ref={box} className={`ads-na${side ? ` ads-na--${side}` : ""}`}>
      <button
        type="button"
        className={`${className} is-na`}
        aria-disabled="true"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        {children}
      </button>
      {open && (
        <span role="tooltip" id={id} className="ads-tip__box ads-na__box">
          {why}
        </span>
      )}
    </span>
  );
}
