import type { Verdict } from "@/lib/tests/model";

export const VERDICT: Record<Verdict, { label: string; short: string; cls: string }> = {
  ok: { label: "Dobrze", short: "✓", cls: "bg-moss-soft text-moss" },
  partial: { label: "Częściowo", short: "½", cls: "bg-amber-soft text-ink" },
  wrong: { label: "Źle", short: "✗", cls: "bg-accent-soft text-accent" },
  empty: { label: "Brak odpowiedzi", short: "—", cls: "bg-paper-3 text-muted" },
  pending: { label: "Czeka na ocenę", short: "?", cls: "bg-sky-soft text-sky" },
};
