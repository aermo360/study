"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";

/** Zamyka okienko/menu klawiszem Escape (działa też, gdy fokus został poza oknem). */
export function useEscape(active: boolean, onEscape: () => void) {
  const cb = useRef(onEscape);
  useEffect(() => {
    cb.current = onEscape;
  });
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cb.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}

/** Zamyka element po kliknięciu (dotknięciu) poza nim albo klawiszem Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEscape(open, close);
  const cb = useRef(close);
  useEffect(() => {
    cb.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) cb.current();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, ref]);
}

/**
 * Element, którego symulator celowo nie odtwarza: wygląda na wyłączony, a kliknięcie (także dotknięcie na tablicy
 * czy rzutniku) pokazuje dymek z krótkim wyjaśnieniem. Sam `title` nie wystarcza, bo nie działa na ekranach dotykowych.
 */
export function Unavailable({ className = "", why, children, align = "left", label }: { className?: string; why: string; children: ReactNode; align?: "left" | "right"; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  return (
    <span ref={ref} className="tt-explain">
      <button type="button" className={`${className} is-unavailable`} aria-disabled="true" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {children}
      </button>
      {open && (
        <span role="status" className={`tt-explain__bubble${align === "right" ? " is-right" : ""}`}>
          {why}
        </span>
      )}
    </span>
  );
}

/** Przycisk z rozwijanym panelem (filtry, kolumny): zamyka się klawiszem Escape i kliknięciem poza nim. */
export function Popover({ button, className = "tt-btn tt-btn--grey", children, align = "left", label }: { button: ReactNode; className?: string; children: (close: () => void) => ReactNode; align?: "left" | "right"; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  // Po wyborze opcji fokus wraca na przycisk (bez refa: funkcja trafia do panelu w trakcie renderu).
  const close = () => {
    setOpen(false);
    document.getElementById(id)?.focus();
  };
  useDismiss(ref, open, () => setOpen(false));
  return (
    <span ref={ref} className="tt-pop">
      <button id={id} type="button" className={className} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {button}
      </button>
      {open && (
        <div role="dialog" aria-label={label} className={`tt-pop__panel${align === "right" ? " is-right" : ""}`}>
          {children(close)}
        </div>
      )}
    </span>
  );
}
