"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLang } from "@/components/game/lang-context";
import { LANG_INFO } from "@/lib/game/i18n";
import { BUILT_IN_LABELS, TAG_DEFS, TRIGGER_DEFS, VARIABLE_DEFS } from "@/lib/gtm/defs";
import { gtx, type Vars } from "@/lib/gtm/i18n";
import { BUILT_IN_TRIGGERS, type BuiltIn, type Container, type TagType, type TriggerType, type VariableType } from "@/lib/gtm/model";
import { useGt } from "./i18n";

const TAG_ICON: Record<TagType, { text: string; bg: string }> = {
  googleTag: { text: "G", bg: "var(--gtm-blue)" },
  ga4Event: { text: "GA", bg: "var(--gtm-orange)" },
  adsConversion: { text: "Ads", bg: "var(--gtm-green)" },
  conversionLinker: { text: "↔", bg: "var(--gtm-teal)" },
  metaPixel: { text: "M", bg: "#3b5bdb" },
  tiktokPixel: { text: "Tt", bg: "#161823" },
  clarity: { text: "C", bg: "#0f6cbd" },
  html: { text: "</>", bg: "var(--gtm-muted)" },
};

const TRIGGER_ICON: Record<TriggerType, { text: string; bg: string }> = {
  consentInit: { text: "✓", bg: "var(--gtm-yellow)" },
  init: { text: "◔", bg: "var(--gtm-yellow)" },
  pageview: { text: "◉", bg: "var(--gtm-blue)" },
  domReady: { text: "◧", bg: "var(--gtm-teal)" },
  windowLoaded: { text: "▣", bg: "var(--gtm-teal)" },
  clickAll: { text: "✚", bg: "var(--gtm-green)" },
  clickLinks: { text: "↗", bg: "var(--gtm-green)" },
  formSubmit: { text: "✉", bg: "var(--gtm-purple)" },
  scrollDepth: { text: "↕", bg: "var(--gtm-orange)" },
  customEvent: { text: "{ }", bg: "var(--gtm-orange)" },
  group: { text: "⊞", bg: "var(--gtm-muted)" },
};

const VAR_ICON: Record<VariableType, { text: string; bg: string }> = {
  dlv: { text: "DL", bg: "var(--gtm-blue)" },
  constant: { text: "C", bg: "var(--gtm-muted)" },
  url: { text: "URL", bg: "var(--gtm-teal)" },
  lookup: { text: "⇄", bg: "var(--gtm-purple)" },
};

export function TagIcon({ type, size = 32 }: { type: TagType; size?: number }) {
  const i = TAG_ICON[type];
  return (
    <span className="gtm-ticon" style={{ background: i.bg, width: size, height: size, fontSize: size < 28 ? 10 : 13 }} aria-hidden>
      {i.text}
    </span>
  );
}

export function TriggerIcon({ type, size = 32 }: { type: TriggerType; size?: number }) {
  const i = TRIGGER_ICON[type];
  return (
    <span className="gtm-ticon" style={{ background: i.bg, width: size, height: size, borderRadius: "50%", fontSize: size < 24 ? 10 : 13 }} aria-hidden>
      {i.text}
    </span>
  );
}

export function VarIcon({ type, size = 28 }: { type: VariableType | "builtin"; size?: number }) {
  const i = type === "builtin" ? { text: "★", bg: "var(--gtm-line)" } : VAR_ICON[type];
  return (
    <span className="gtm-ticon" style={{ background: i.bg, width: size, height: size, fontSize: 11 }} aria-hidden>
      {i.text}
    </span>
  );
}

const BUILT_IN_TRIGGER_NAMES = new Set(BUILT_IN_TRIGGERS.map((x) => x.name));

/** Nazwa reguły do wyświetlenia: wbudowane („Wszystkie strony”…) w języku ucznia, własne tak, jak je wpisano. */
export function trigName(name: string, t: (pl: string, vars?: Vars) => string): string {
  return BUILT_IN_TRIGGER_NAMES.has(name) ? t(name) : name;
}

export function TriggerChip({ type, name, block }: { type: TriggerType; name: string; block?: boolean }) {
  const t = useGt();
  return (
    <span className={`gtm-chip${block ? " gtm-chip--block" : ""}`} title={t(TRIGGER_DEFS[type].label)}>
      <span className="gtm-chip__dot" style={block ? undefined : { background: TRIGGER_ICON[type].bg }}>
        {block ? "⊘" : TRIGGER_ICON[type].text}
      </span>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{trigName(name, t)}</span>
    </span>
  );
}

export function tagTypeLabel(t: TagType) {
  return TAG_DEFS[t].label;
}
export function triggerTypeLabel(t: TriggerType) {
  return TRIGGER_DEFS[t].label;
}
export function varTypeLabel(t: VariableType) {
  return VARIABLE_DEFS[t].label;
}

/* ------------------------------------------------------------------ okna */

export function Modal({ title, onClose, children, footer, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const t = useGt();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="gtm-modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`gtm-modal${wide ? " gtm-modal--wide" : ""}`} role="dialog" aria-modal="true" tabIndex={-1} ref={ref}>
        <div className="gtm-modal__head">
          <h2>{title}</h2>
          <button type="button" className="gtm-icon-btn" onClick={onClose} aria-label={t("Zamknij")}>
            ✕
          </button>
        </div>
        <div className="gtm-modal__body">{children}</div>
        {footer && <div className="gtm-modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Panel wysuwany z prawej (edycja tagu, reguły, zmiennej). */
export function Sheet({
  name,
  onName,
  onClose,
  onSave,
  saveLabel,
  children,
  narrow,
  extra,
  title,
}: {
  name?: string;
  onName?: (v: string) => void;
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
  children: ReactNode;
  narrow?: boolean;
  extra?: ReactNode;
  title?: string;
}) {
  const t = useGt();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="gtm-sheet-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`gtm-sheet${narrow ? " gtm-sheet--narrow" : ""}`} role="dialog" aria-modal="true">
        <div className="gtm-sheet__head">
          <button type="button" className="gtm-icon-btn" onClick={onClose} aria-label={t("Zamknij")}>
            ✕
          </button>
          {onName ? (
            <input className="gtm-sheet__name" value={name ?? ""} onChange={(e) => onName(e.target.value)} aria-label={t("Nazwa")} />
          ) : (
            <strong style={{ flex: 1, fontSize: 20, fontWeight: 400 }}>{title}</strong>
          )}
          {extra}
          {onSave && (
            <button type="button" className="gtm-btn gtm-btn--primary" onClick={onSave}>
              {saveLabel ?? t("Zapisz")}
            </button>
          )}
        </div>
        <div className="gtm-sheet__body">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ zmienne {{…}} */

export function variableNames(c: Container): { builtIns: BuiltIn[]; user: { name: string; type: VariableType }[] } {
  return { builtIns: c.builtIns, user: c.variables.map((v) => ({ name: v.name, type: v.type })) };
}

export function VarPicker({ container, onPick, onClose }: { container: Container; onPick: (name: string) => void; onClose: () => void }) {
  const t = useGt();
  const [q, setQ] = useState("");
  const { builtIns, user } = variableNames(container);
  const f = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  return (
    <Modal title={t("Wybierz zmienną")} onClose={onClose}>
      <input className="gtm-search" placeholder={t("Szukaj")} value={q} onChange={(e) => setQ(e.target.value)} autoFocus style={{ width: "100%", marginBottom: 8 }} />
      <ul className="gtm-picker">
        {user.filter((u) => f(u.name)).length > 0 && <li className="gtm-picker__group">{t("Zmienne zdefiniowane przez użytkownika")}</li>}
        {user
          .filter((u) => f(u.name))
          .map((u) => (
            <li key={u.name}>
              <button type="button" onClick={() => onPick(u.name)}>
                <VarIcon type={u.type} />
                <span>
                  <strong>{u.name}</strong>
                  <small>{t(varTypeLabel(u.type))}</small>
                </span>
              </button>
            </li>
          ))}
        <li className="gtm-picker__group">{t("Zmienne wbudowane")}</li>
        {builtIns
          .filter((b) => f(b) || f(t(BUILT_IN_LABELS[b])))
          .map((b) => (
            <li key={b}>
              <button type="button" onClick={() => onPick(b)}>
                <VarIcon type="builtin" />
                <span>
                  <strong>{b}</strong>
                  <small>{BUILT_IN_LABELS[b] !== b ? t(BUILT_IN_LABELS[b]) : t("Zmienna wbudowana")}</small>
                </span>
              </button>
            </li>
          ))}
      </ul>
      <p className="gtm-small gtm-muted" style={{ marginTop: 12 }}>
        {t("Nie widzisz zmiennej kliknięcia albo formularza? Włącz ją w Zmienne → Zmienne wbudowane → Skonfiguruj.")}
      </p>
    </Modal>
  );
}

/** Pole tekstowe z przyciskiem wstawiania zmiennej (klocek). */
export function VarInput({
  value,
  onChange,
  container,
  placeholder,
  mono,
  ariaLabel,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  container: Container;
  placeholder?: string;
  mono?: boolean;
  ariaLabel?: string;
  id?: string;
}) {
  const t = useGt();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const insert = (name: string) => {
    const el = ref.current;
    const token = `{{${name}}}`;
    if (el && el.selectionStart !== null && value) {
      const a = el.selectionStart;
      const b = el.selectionEnd ?? a;
      onChange(value.slice(0, a) + token + value.slice(b));
    } else onChange(token);
    setOpen(false);
  };
  return (
    <div className="gtm-input-wrap">
      <input
        id={id}
        ref={ref}
        className={`gtm-input${mono ? " gtm-input--mono" : ""}`}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" className="gtm-varbtn" title={t("Wstaw zmienną")} aria-label={t("Wstaw zmienną")} onClick={() => setOpen(true)}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path fill="currentColor" d="M4 9h3V6h4v3h2V6h4v3h3v9H4V9zm2 2v5h12v-5H6z" />
        </svg>
      </button>
      {open && <VarPicker container={container} onPick={insert} onClose={() => setOpen(false)} />}
    </div>
  );
}

export function Field({ label, help, error, children, htmlFor }: { label: ReactNode; help?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="gtm-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {help && <div className="gtm-field__help">{help}</div>}
      {error && <div className="gtm-field__err">{error}</div>}
    </div>
  );
}

export function useFieldId() {
  return useId();
}

const plain = (pl: string, vars?: Vars) => gtx("pl", pl, vars);

/** Krótkie „x minut temu”; `t` z useGt() daje tekst w języku ucznia (bez niego po polsku). */
export function ago(iso: string, t: (pl: string, vars?: Vars) => string = plain): string {
  const d = new Date(iso).getTime();
  const s = Math.max(0, Math.round((Date.now() - d) / 1000));
  if (s < 60) return t("przed chwilą");
  if (s < 3600) return t("{n} min temu", { n: Math.round(s / 60) });
  return new Date(iso).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
}

/** Przełącznik PL / UA / RU w pasku symulatora (gdy dostępny jest więcej niż jeden język). */
export function GtmLangSwitch() {
  const { lang, available, setLang } = useLang();
  if (available.length < 2) return null;
  return (
    <span className="gtm-lang" role="group" aria-label="Język / Мова / Язык">
      {available.map((l) => (
        <button key={l} type="button" aria-pressed={l === lang} className={l === lang ? "is-on" : ""} title={LANG_INFO[l].name} onClick={() => setLang(l)}>
          {LANG_INFO[l].label}
        </button>
      ))}
    </span>
  );
}
