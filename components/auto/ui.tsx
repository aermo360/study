"use client";

import { useId, useRef, useState } from "react";
import { APPS, MODULE_DEFS, moduleTitle } from "@/lib/auto/modules";
import type { Module } from "@/lib/auto/model";

/** Okrągła ikona aplikacji modułu (jak w Make): kolor aplikacji i znak. */
export function ModuleIcon({ module, size = 56 }: { module: Pick<Module, "type">; size?: number }) {
  const app = APPS[MODULE_DEFS[module.type].app];
  return (
    <span className="auto-icon" style={{ width: size, height: size, background: app.color, fontSize: Math.round(size * 0.42) }} aria-hidden>
      {app.glyph}
    </span>
  );
}

export type MapSource = { module: Module; outputs: { name: string; label: string }[] };

/** Lista elementów do wstawienia: wyjścia modułów, które są przed edytowanym modułem. */
export function MapPicker({ sources, onPick, onClose }: { sources: MapSource[]; onPick: (ref: string) => void; onClose: () => void }) {
  return (
    <div className="auto-picker" role="dialog" aria-label="Wstaw element z poprzednich modułów">
      <div className="auto-picker__head">
        <strong>Wstaw element</strong>
        <button type="button" className="gtm-icon-btn" aria-label="Zamknij" onClick={onClose}>
          ×
        </button>
      </div>
      {sources.length === 0 && <p className="gtm-small gtm-muted">Przed tym modułem nie ma jeszcze modułów z danymi.</p>}
      {sources.map((s) => (
        <div key={s.module.id} className="auto-picker__group">
          <div className="auto-picker__title">
            <ModuleIcon module={s.module} size={22} /> {s.module.id}. {moduleTitle(s.module)}
          </div>
          {s.outputs.length === 0 && <p className="gtm-small gtm-muted">Ten moduł nie ma pól wyjściowych (najpierw je zdefiniuj).</p>}
          <div className="auto-picker__items">
            {s.outputs.map((o) => (
              <button key={o.name} type="button" className="auto-pill" title={o.label} onClick={() => onPick(`{{${s.module.id}.${o.name}}}`)}>
                {o.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Pole tekstowe z przyciskiem „Wstaw” (mapowanie {{n.pole}} wstawiane w miejscu kursora). */
export function MapInput({
  value,
  onChange,
  sources,
  multiline,
  rows = 3,
  placeholder,
  id,
  ariaLabel,
  max = 4000,
}: {
  value: string;
  onChange: (v: string) => void;
  sources: MapSource[];
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  /** Limit znaków z `lib/auto/schema.ts`: dłuższy tekst się nie zapisze, więc mówimy o tym od razu. */
  max?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const insert = (token: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    onChange(next);
    setOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };
  return (
    <div className="auto-map" style={value.length > max ? { flexWrap: "wrap" } : undefined}>
      {multiline ? (
        <textarea
          ref={ref}
          id={id}
          className="gtm-textarea auto-map__input"
          rows={rows}
          value={value}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
        />
      ) : (
        <input ref={ref} id={id} className="gtm-input auto-map__input" value={value} placeholder={placeholder} aria-label={ariaLabel} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      )}
      <button type="button" className="auto-map__btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} title="Wstaw dane z poprzednich modułów">
        + Wstaw
      </button>
      {open && <MapPicker sources={sources} onPick={insert} onClose={() => setOpen(false)} />}
      {value.length > max && (
        <p className="gtm-small" style={{ color: "var(--gtm-red)", flexBasis: "100%", margin: 0 }} role="alert">
          Za długi tekst: {value.length} z {max} znaków. Skróć go, inaczej scenariusz się nie zapisze.
        </p>
      )}
    </div>
  );
}

export function useUid(): string {
  return useId().replace(/:/g, "");
}

/** Pakiet w inspektorze: pole po polu, teksty jak są (z nowymi liniami), reszta jako JSON. */
export function JsonView({ value }: { value: unknown }) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return <pre className="auto-json">{JSON.stringify(value, null, 2)}</pre>;
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return <pre className="auto-json">{"{}"}</pre>;
  return (
    <dl className="auto-kv">
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{typeof v === "string" ? v || "(puste)" : JSON.stringify(v, null, 2)}</dd>
        </div>
      ))}
    </dl>
  );
}
