import type { CSSProperties, ReactNode } from "react";
import { UNIVERSITIES, isUniversityCode } from "@/lib/universities";

// Klasy bazowe z app/globals.css (@layer components); tu tylko skróty.
export const inputCls = "input";
export const btnCls = "btn btn-primary";
export const btnSecondaryCls = "btn btn-secondary";
export const btnGhostCls = "btn btn-ghost btn-sm";
export const linkCls = "link";

/** Opóźnienie animacji wejścia dla n-tego elementu. */
export const rise = (i: number) => ({ className: "rise", style: { "--i": i } as CSSProperties });

export function PageTitle({
  eyebrow,
  children,
  actions,
  sub,
}: {
  eyebrow?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <header className="rise mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="font-display text-4xl leading-[1.05] text-ink sm:text-5xl">{children}</h1>
        {sub && <div className="mt-3 text-sm text-muted">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  title,
  aside,
  children,
  i = 0,
  className = "",
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  i?: number;
  className?: string;
}) {
  return (
    <section className={`card rise mb-6 p-5 sm:p-6 ${className}`} style={{ "--i": i } as CSSProperties}>
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="font-display text-xl">{title}</h2>}
          {aside && <div className="text-sm text-muted">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold text-ink-2">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong px-5 py-8 text-center text-sm text-muted">
      {children}
    </div>
  );
}

/** Znaczek uczelni w jej kolorze z tokenów motywu (app/themes.css). */
export function UniBadge({ code, size = "sm" }: { code: string; size?: "sm" | "md" }) {
  return (
    <span
      data-uni={code}
      className={`inline-flex items-center rounded-md font-bold tracking-wide ${size === "md" ? "px-2 py-1 text-xs" : "px-1.5 py-0.5 text-[0.68rem]"}`}
      style={{ background: "var(--uni-brand)", color: "var(--uni-bg)" }}
    >
      {isUniversityCode(code) ? UNIVERSITIES[code].short : code}
    </span>
  );
}

/** Pasek w kolorze uczelni (lewa krawędź wierszy zajęć). */
export function UniStripe({ code }: { code: string }) {
  return (
    <span
      data-uni={code}
      aria-hidden
      className="absolute inset-y-2 left-0 w-[3px] rounded-full"
      style={{ background: "var(--uni-brand)" }}
    />
  );
}

const STATUS = {
  planned: { label: "zaplanowane", cls: "bg-sky-soft text-sky" },
  done: { label: "odbyły się", cls: "bg-moss-soft text-moss" },
  cancelled: { label: "odwołane", cls: "bg-paper-3 text-muted line-through" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${STATUS[status].cls}`}>
      {STATUS[status].label}
    </span>
  );
}

export function Stat({ label, value, hint, i = 0 }: { label: string; value: ReactNode; hint?: ReactNode; i?: number }) {
  return (
    <div className="card rise px-5 py-4 sm:p-5" style={{ "--i": i } as CSSProperties}>
      <div className="eyebrow">{label}</div>
      <div className="font-display num mt-1.5 text-2xl sm:mt-2 sm:text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rise mb-6 rounded-xl border border-line-strong bg-amber-soft px-4 py-3 text-sm text-ink">{children}</div>
  );
}

const plnFmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
export function formatPln(grosze: number): string {
  return plnFmt.format(grosze / 100);
}

/** „sala S47 210” albo „online” dla zajęć zdalnych (import planu zapisuje room = "online"). */
export function roomLabel(room: string | null | undefined): string | null {
  if (!room) return null;
  return room.toLowerCase() === "online" ? "online" : `sala ${room}`;
}
