"use client";

import { useState } from "react";
import type { Grade, GradeItem } from "@/lib/ads/model";
import type { StepProgress } from "@/lib/gtm/grade";
import type { GtmStep } from "@/lib/gtm/scenario-types";
import { useGt } from "./i18n";
import { Sheet } from "./ui";

/** Numer kroku w kółku: zielony (zrobione), szary (jeszcze nie), niebieski (następny). */
function StepBadge({ n, state }: { n: number; state: "done" | "next" | "todo" | "info" }) {
  return <span className={`gtm-step__n gtm-step__n--${state}`}>{state === "done" ? "✓" : n}</span>;
}

export function nextStepIndex(steps: GtmStep[], progress: StepProgress[] | null): number {
  if (!progress) return 0;
  const i = steps.findIndex((s, k) => s.checks.length > 0 && progress[k]?.done === false);
  return i < 0 ? steps.length - 1 : i;
}

/** Panel „Kroki zadania”: lista kroków, podpowiedzi na żądanie i „Sprawdź postęp” na bieżącym szkicu. */
export function StepsPanel({
  steps,
  progress,
  busy,
  error,
  onCheck,
  onClose,
  onShow,
  note,
}: {
  steps: GtmStep[];
  progress: StepProgress[] | null;
  busy: boolean;
  error: string | null;
  onCheck: () => void;
  onClose: () => void;
  /** Symulator z płótnem: „Pokaż gdzie” wskazuje palcem miejsce kroku. */
  onShow?: (index: number) => void;
  /** Własny opis „Sprawdź postęp” (domyślnie tekst symulatora GTM). */
  note?: string;
}) {
  const t = useGt();
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const next = nextStepIndex(steps, progress);
  const graded = steps.filter((s) => s.checks.length > 0).length;
  const done = progress ? progress.filter((p) => p.done === true).length : 0;
  return (
    <Sheet title={t("Kroki zadania")} onClose={onClose} narrow>
      <div className="gtm-card">
        <div className="gtm-card__head">
          <h3>{progress ? t("Zrobione: {done} z {all}", { done, all: graded }) : t("Postęp nie był jeszcze sprawdzany")}</h3>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={onCheck} disabled={busy}>
            {busy ? t("Sprawdzam…") : t("Sprawdź postęp")}
          </button>
        </div>
        <div className="gtm-card__body gtm-small gtm-muted">
          {note ?? t("„Sprawdź postęp” przechodzi ścieżki po sklepie z Twoim obecnym kontenerem (bez publikacji i bez punktów) i zaznacza zrobione kroki.")}
          {error && <div className="gtm-field__err">{error}</div>}
        </div>
      </div>
      <ol className="gtm-steps">
        {steps.map((st, i) => {
          const p = progress?.[i];
          const state = p?.done === true ? "done" : st.checks.length === 0 ? "info" : i === next ? "next" : "todo";
          return (
            <li key={i} className={`gtm-step gtm-step--${state}`}>
              <div className="gtm-step__head">
                <StepBadge n={i + 1} state={state} />
                <strong>{st.title}</strong>
                {state === "next" && <span className="gtm-badge gtm-badge--warn">{t("następny krok")}</span>}
              </div>
              <ul className="gtm-step__detail">
                {st.detail.map((d, k) => (
                  <li key={k}>{d}</li>
                ))}
              </ul>
              {p?.done === false && p.tip && (
                <div className="gtm-step__tip">
                  <strong>{t("Co poprawić:")}</strong> {p.tip}
                </div>
              )}
              <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}>
                {open[i] ? t("Ukryj podpowiedź") : t("Podpowiedź")}
              </button>
              {onShow && (
                <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => onShow(i)}>
                  👉 {t("Pokaż gdzie")}
                </button>
              )}
              {open[i] && <div className="gtm-step__hint">💡 {st.hint}</div>}
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}

/** Karta na przeglądzie: następny krok i wejście do panelu kroków. */
export function NextStepCard({ steps, progress, onOpen }: { steps: GtmStep[]; progress: StepProgress[] | null; onOpen: () => void }) {
  const t = useGt();
  if (!steps.length) return null;
  const i = nextStepIndex(steps, progress);
  const st = steps[i];
  const allDone = !!progress && steps.every((s, k) => s.checks.length === 0 || progress[k]?.done === true);
  return (
    <section className="gtm-card gtm-next">
      <div className="gtm-card__head">
        <h3>{allDone ? t("Wszystkie kroki zrobione") : t("Następny krok {n} z {all}", { n: i + 1, all: steps.length })}</h3>
        <button type="button" className="gtm-btn" onClick={onOpen}>
          {t("Kroki i podpowiedzi")}
        </button>
      </div>
      <div className="gtm-card__body">
        {allDone ? (
          <p style={{ margin: 0 }}>{t("Sprawdź wszystko w podglądzie i opublikuj wersję (Prześlij).")}</p>
        ) : (
          <>
            <strong>{st.title}</strong>
            <ul className="gtm-step__detail">
              {st.detail.map((d, k) => (
                <li key={k}>{d}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** Ocena pogrupowana krokami zadania (pozycje spoza kroków na końcu). */
export function GradeSteps({ grade, steps }: { grade: Grade; steps?: GtmStep[] }) {
  const t = useGt();
  const used = new Set<string>();
  const groups: { title: string; n: number | null; items: GradeItem[] }[] = [];
  (steps ?? []).forEach((st, i) => {
    const items = grade.items.filter((it) => st.checks.includes(it.id));
    items.forEach((it) => used.add(it.id));
    if (items.length) groups.push({ title: st.title, n: i + 1, items });
  });
  const rest = grade.items.filter((it) => !used.has(it.id));
  if (rest.length) groups.push({ title: groups.length ? t("Pozostałe") : "", n: null, items: rest });
  return (
    <>
      {groups.map((g, k) => {
        const ok = g.items.every((i) => i.ok);
        const some = g.items.some((i) => i.earned > 0);
        return (
          <div key={k} className="gtm-grade-step">
            {g.title && (
              <div className="gtm-grade-step__head">
                <span className={ok ? "gtm-ok" : some ? "gtm-part" : "gtm-no"}>{ok ? "✓" : some ? "◐" : "✗"}</span>
                <strong>{g.n ? t("Krok {n}: {title}", { n: g.n, title: g.title }) : g.title}</strong>
                <span className="gtm-small gtm-muted">
                  {Math.round(g.items.reduce((s, i) => s + i.earned, 0) * 10) / 10}/{g.items.reduce((s, i) => s + i.max, 0)}
                </span>
              </div>
            )}
            {g.items.map((i) => {
              const part = !i.ok && i.earned > 0;
              return (
                <div key={i.id} className="gtm-grade-item">
                  <span className={i.ok ? "gtm-ok" : part ? "gtm-part" : "gtm-no"}>{i.ok ? "✓" : part ? "◐" : "✗"}</span>
                  <div>
                    <strong style={{ fontWeight: 500 }}>{i.label}</strong>
                    <p>{i.why}</p>
                    {i.fix && (
                      <p>
                        <strong>{t("Jak poprawić:")}</strong> {i.fix}
                      </p>
                    )}
                  </div>
                  <span className="gtm-small gtm-muted">
                    {i.earned}/{i.max}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
}
