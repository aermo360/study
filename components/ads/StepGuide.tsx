"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Campaign, Grade } from "@/lib/ads/model";
import { progressFor, type AdsStep, type StepProgress, type StepState } from "@/lib/ads/steps";
import type { AdsBackend } from "./backend";
import { useTx } from "./i18n";
import { Icon } from "./ui";

type State = StepState | null;

const MARK: Record<StepState, string> = { done: "✓", partial: "◐", todo: "○" };

/**
 * Pasek „Krok po kroku” nad menedżerem reklam: kroki w kolejności kreatora, szczegóły wybranego kroku i „Sprawdź postęp”.
 * Stan kroków liczy serwer z tej samej oceny co po publikacji (bez punktów i poprawek); po publikacji liczymy go z raportu.
 */
export function StepGuide({ steps, scenarioId, draft, published, grade, backend }: { steps?: AdsStep[]; scenarioId: string; draft: Campaign; published: boolean; grade: Grade | null; backend: AdsBackend }) {
  const t = useTx();
  const checkable = useMemo(() => !!steps?.some((s) => s.checks.length), [steps]);
  const [progress, setProgress] = useState<StepProgress[] | null>(() => (steps && grade ? progressFor(steps, grade) : null));
  const [checkedDraft, setCheckedDraft] = useState<Campaign | null>(grade ? draft : null);
  const [open, setOpen] = useState(!published);
  const [current, setCurrent] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Po publikacji stan kroków wynika z raportu (ta sama ocena), bez dodatkowego żądania.
  const lastGrade = useRef(grade);
  useEffect(() => {
    if (!steps || !grade || lastGrade.current === grade) return;
    lastGrade.current = grade;
    const t0 = setTimeout(() => {
      setProgress(progressFor(steps, grade));
      setCheckedDraft(draft);
    }, 0);
    return () => clearTimeout(t0);
  }, [grade, steps, draft]);

  if (!steps?.length) return null;

  const stateOf = (i: number): State => {
    const step = steps[i];
    if (step.id === "publish") return published ? "done" : null;
    return progress?.find((p) => p.id === step.id)?.state ?? null;
  };
  const counted = steps.filter((s) => s.checks.length || s.id === "publish");
  const done = steps.filter((s, i) => (s.checks.length || s.id === "publish") && stateOf(i) === "done").length;
  const stale = !!progress && checkedDraft !== draft;

  const check = async () => {
    if (!backend.progress) return;
    setBusy(true);
    setError("");
    try {
      const r = await backend.progress(scenarioId, draft);
      if (!r.ok) setError(r.error);
      else {
        setProgress(r.progress);
        setCheckedDraft(draft);
        // Otwórz pierwszy krok, który jeszcze wymaga pracy.
        const next = steps.findIndex((s) => {
          if (s.id === "publish") return false;
          const st = r.progress.find((p) => p.id === s.id)?.state;
          return st === "todo" || st === "partial";
        });
        if (next >= 0) setCurrent(next);
        setOpen(true);
      }
    } catch {
      setError(t("Brak połączenia z serwerem. Spróbuj za chwilę."));
    }
    setBusy(false);
  };

  const step = steps[current];
  const st = stateOf(current);
  const count = progress?.find((p) => p.id === step.id)?.count;

  return (
    <section className={`ads-steps${open ? " is-open" : ""}`} aria-label={t("Krok po kroku")}>
      <div className="ads-steps__bar">
        <button type="button" className="ads-steps__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Icon name="chevron" size={12} className={open ? "ads-rot90" : undefined} />
          <strong>{t("Krok po kroku")}</strong>
        </button>
        <ol className="ads-steps__chips">
          {steps.map((s, i) => {
            const state = stateOf(i);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`ads-steps__chip${state ? ` is-${state}` : ""}${i === current ? " is-current" : ""}`}
                  aria-current={i === current ? "step" : undefined}
                  aria-label={`${i + 1}. ${s.title}${state ? ` (${state === "done" ? t("zrobione") : state === "partial" ? t("częściowo") : t("jeszcze nie")})` : ""}`}
                  title={s.title}
                  onClick={() => {
                    setCurrent(i);
                    setOpen(true);
                  }}
                >
                  <span className="ads-steps__num" aria-hidden="true">
                    {state ? MARK[state] : i + 1}
                  </span>
                  <span className="ads-steps__name">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {checkable && (
          <div className="ads-steps__actions">
            {progress && (
              <span className="ads-steps__sum" aria-live="polite">
                {t("Zrobione: {done} z {all}", { done, all: counted.length })}
              </span>
            )}
            {backend.progress && (
              <button type="button" className="ads-btn ads-btn--primary ads-steps__check" onClick={() => void check()} disabled={busy}>
                {busy ? t("Sprawdzam…") : t("Sprawdź postęp")}
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <p className="ads-steps__error" role="alert">
          {error}
        </p>
      )}
      {open && (
        <div className="ads-steps__panel">
          <div className="ads-steps__head">
            <span className="ads-steps__of">{t("Krok {n} z {all}", { n: current + 1, all: steps.length })}</span>
            <h3>{step.title}</h3>
            {st && (
              <span className={`ads-steps__badge is-${st}`}>
                {MARK[st]} {st === "done" ? t("Zrobione") : st === "partial" ? t("Częściowo") : t("Jeszcze nie")}
                {count ? ` · ${t("poprawione błędy: {done} z {all}", { done: count.done, all: count.total })}` : ""}
              </span>
            )}
          </div>
          <ul className="ads-steps__detail">
            {step.detail.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          {step.hint && <p className="ads-steps__hint">💡 {step.hint}</p>}
          <div className="ads-steps__foot">
            <span className="ads-steps__legend">
              {checkable
                ? stale
                  ? t("Kampania zmieniła się od ostatniego sprawdzenia: kliknij „Sprawdź postęp”, żeby odświeżyć znaczniki.")
                  : progress
                    ? t("✓ ustawione dobrze (czasem już domyślnie) · ◐ częściowo · ○ jeszcze nie. Punkty i wskazówki zobaczysz w raporcie po publikacji.")
                    : t("Zrób krok i kliknij „Sprawdź postęp”: przy krokach pojawią się znaczniki ✓.")
                : t("Ocena przyjdzie po ostatnim dniu rund.")}
            </span>
            <span className="ads-steps__nav">
              <button type="button" className="ads-btn ads-btn--ghost" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>
                {t("Poprzedni")}
              </button>
              <button type="button" className="ads-btn" disabled={current === steps.length - 1} onClick={() => setCurrent((c) => c + 1)}>
                {t("Następny krok")}
              </button>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
