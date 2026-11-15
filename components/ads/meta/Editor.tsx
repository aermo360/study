"use client";

import { useEffect, useRef } from "react";
import { duplicateAd, duplicateAdSet, emptyAd, newId } from "@/lib/ads/draft";
import type { Campaign, Issue } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { useTx } from "../i18n";
import { Icon, Toggle } from "../ui";
import { AdPreview } from "./AdPreview";
import { AudienceGauge } from "./AudienceGauge";
import { AdForm, AdSetForm, CampaignForm, CampaignScore } from "./forms";

export type Selection = { level: "campaign" } | { level: "adSet"; s: number } | { level: "ad"; s: number; a: number };

/** Ścieżka problemu („adSets.0.ads.1.url”) → element do pokazania w edytorze. */
export function selectionOf(path: string): Selection {
  const m = /^adSets\.(\d+)(?:\.ads\.(\d+))?/.exec(path);
  if (!m) return { level: "campaign" };
  return m[2] !== undefined ? { level: "ad", s: Number(m[1]), a: Number(m[2]) } : { level: "adSet", s: Number(m[1]) };
}

function order(c: Campaign): Selection[] {
  return [{ level: "campaign" }, ...c.adSets.flatMap((s, i): Selection[] => [{ level: "adSet", s: i }, ...s.ads.map((_, j): Selection => ({ level: "ad", s: i, a: j }))])];
}

const same = (a: Selection, b: Selection) => JSON.stringify(a) === JSON.stringify(b);

export type SaveState = "saved" | "saving" | "dirty" | "error";

/** Komunikaty, które nie mają własnego pola w formularzu (np. „nic się nie wyświetli”). */
function LooseIssues({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return (
    <div className="ads-issues">
      {issues.map((i, n) => (
        <div key={n} className={`ads-field__msg ads-field__msg--${i.level === "error" ? "error" : "warn"}`}>
          <Icon name={i.level === "error" ? "error" : "warn"} size={14} /> {i.message}
        </div>
      ))}
    </div>
  );
}

export function Editor({
  draft,
  onChange,
  issues,
  platform,
  scenario,
  selection,
  onSelect,
  saveState,
  onClose,
  onReview,
  onChangeObjective,
  jump,
  onJumped,
}: {
  draft: Campaign;
  onChange: (c: Campaign) => void;
  issues: Issue[];
  platform: PlatformDef;
  scenario: PublicScenario;
  selection: Selection;
  onSelect: (s: Selection) => void;
  saveState: SaveState;
  onClose: () => void;
  onReview: () => void;
  onChangeObjective: () => void;
  /** Problem kliknięty w „Przejrzyj i opublikuj”: przewiń do jego pola. */
  jump?: Issue | null;
  onJumped?: (v: null) => void;
}) {
  const t = useTx();
  const hasIssue = (prefix: string, level: Issue["level"] = "error") => issues.some((i) => i.level === level && (prefix === "" ? !i.path.startsWith("adSets.") : i.path === prefix || i.path.startsWith(`${prefix}.`)));
  const steps = order(draft);
  const at = Math.max(0, steps.findIndex((s) => same(s, selection)));
  const sel = steps[at] ?? { level: "campaign" };
  const set = sel.level !== "campaign" ? draft.adSets[sel.s] : undefined;
  const ad = sel.level === "ad" && set ? set.ads[sel.a] : undefined;

  const formRef = useRef<HTMLDivElement>(null);
  const shown = useRef<string | null>(null);
  const selKey = JSON.stringify(sel);
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    if (jump) {
      // Pole z tym komunikatem (albo pierwsze z błędem): przewiń do niego i ustaw fokus.
      const msgs = [...form.querySelectorAll<HTMLElement>(".ads-field__msg")];
      const hit = msgs.find((m) => m.textContent?.includes(jump.message)) ?? msgs.find((m) => m.matches(jump.level === "error" ? ".ads-field__msg--error" : ".ads-field__msg--warn"));
      const box = hit?.closest<HTMLElement>(".ads-field, .ads-issues, .ads-section") ?? hit;
      box?.scrollIntoView({ block: "center" });
      box?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea, button")?.focus({ preventScroll: true });
      onJumped?.(null);
    } else if (shown.current !== null && shown.current !== selKey) {
      // Nowy element (Dalej, drzewo): pokaż formularz od początku, a nie od miejsca, gdzie był poprzedni.
      const top = form.getBoundingClientRect().top;
      if (top < 40) window.scrollTo({ top: window.scrollY + top - 40 });
    }
    shown.current = selKey;
  }, [selKey, jump, onJumped]);

  const loose = issues.filter((i) => (sel.level === "campaign" ? i.path === "adSets" : sel.level === "adSet" ? i.path === `adSets.${sel.s}.ads` : false));

  const updateSet = (i: number, v: Campaign["adSets"][number]) => onChange({ ...draft, adSets: draft.adSets.map((x, j) => (j === i ? v : x)) });

  const addAdSet = () => {
    const src = draft.adSets[draft.adSets.length - 1];
    if (!src) return;
    const copy = duplicateAdSet(src, newId);
    onChange({ ...draft, adSets: [...draft.adSets, copy] });
    onSelect({ level: "adSet", s: draft.adSets.length });
  };

  return (
    <div className="ads-editor">
      <nav className="ads-tree" aria-label={t("Struktura kampanii")}>
        <button type="button" className={`ads-tree__item${sel.level === "campaign" ? " is-active" : ""}`} onClick={() => onSelect({ level: "campaign" })}>
          <Icon name="campaign" />
          <span className="ads-tree__name">{draft.name || t("Nowa kampania")}</span>
          {!draft.on && <small className="ads-muted">{t("wył.")}</small>}
          {hasIssue("") && <span className="ads-dot" aria-label={t("Błędy")} />}
        </button>
        {draft.adSets.map((s, i) => (
          <div key={s.id} className="ads-tree__group">
            <div className={`ads-tree__item ads-tree__item--set${sel.level === "adSet" && sel.s === i ? " is-active" : ""}`}>
              <button type="button" className="ads-tree__main" onClick={() => onSelect({ level: "adSet", s: i })}>
                <Icon name="adset" />
                <span className="ads-tree__name">{s.name || t("Zestaw reklam")}</span>
                {!s.on && <small className="ads-muted">{t("wył.")}</small>}
                {hasIssue(`adSets.${i}`) && <span className="ads-dot" aria-label={t("Błędy")} />}
              </button>
              <span className="ads-tree__tools">
                <button type="button" className="ads-iconbtn" title={t("Duplikuj zestaw")} aria-label={t("Duplikuj zestaw")} onClick={() => (onChange({ ...draft, adSets: [...draft.adSets.slice(0, i + 1), duplicateAdSet(s, newId), ...draft.adSets.slice(i + 1)] }), onSelect({ level: "adSet", s: i + 1 }))}>
                  <Icon name="copy" size={14} />
                </button>
                {draft.adSets.length > 1 && (
                  <button type="button" className="ads-iconbtn" title={t("Usuń zestaw")} aria-label={t("Usuń zestaw")} onClick={() => window.confirm(s.ads.length === 1 ? t("Usunąć zestaw „{name}” razem z reklamą?", { name: s.name || t("Zestaw reklam") }) : t("Usunąć zestaw „{name}” razem z reklamami?", { name: s.name || t("Zestaw reklam") })) && (onChange({ ...draft, adSets: draft.adSets.filter((_, j) => j !== i) }), onSelect({ level: "campaign" }))}>
                    <Icon name="trash" size={14} />
                  </button>
                )}
              </span>
            </div>
            {s.ads.map((a, j) => (
              <div key={a.id} className={`ads-tree__item ads-tree__item--ad${sel.level === "ad" && sel.s === i && sel.a === j ? " is-active" : ""}`}>
                <button type="button" className="ads-tree__main" onClick={() => onSelect({ level: "ad", s: i, a: j })}>
                  <Icon name="ad" />
                  <span className="ads-tree__name">{a.name || t("Reklama")}</span>
                  {!a.on && <small className="ads-muted">{t("wył.")}</small>}
                  {hasIssue(`adSets.${i}.ads.${j}`) && <span className="ads-dot" aria-label={t("Błędy")} />}
                </button>
                <span className="ads-tree__tools">
                  <button type="button" className="ads-iconbtn" title={t("Duplikuj reklamę")} aria-label={t("Duplikuj reklamę")} onClick={() => (updateSet(i, { ...s, ads: [...s.ads.slice(0, j + 1), duplicateAd(a, newId), ...s.ads.slice(j + 1)] }), onSelect({ level: "ad", s: i, a: j + 1 }))}>
                    <Icon name="copy" size={14} />
                  </button>
                  {s.ads.length > 1 && (
                    <button type="button" className="ads-iconbtn" title={t("Usuń reklamę")} aria-label={t("Usuń reklamę")} onClick={() => window.confirm(t("Usunąć reklamę „{name}”?", { name: a.name || t("Reklama") })) && (updateSet(i, { ...s, ads: s.ads.filter((_, k) => k !== j) }), onSelect({ level: "adSet", s: i }))}>
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </span>
              </div>
            ))}
            <button type="button" className="ads-tree__add" onClick={() => (updateSet(i, { ...s, ads: [...s.ads, emptyAd(newId("a"), scenario.client.page)] }), onSelect({ level: "ad", s: i, a: s.ads.length }))}>
              <Icon name="plus" size={13} /> {t("Dodaj reklamę")}
            </button>
          </div>
        ))}
        <button type="button" className="ads-tree__add" onClick={addAdSet}>
          <Icon name="plus" size={13} /> {t("Dodaj zestaw reklam")}
        </button>
      </nav>

      <div className="ads-form" key={selKey} ref={formRef}>
        <div className="ads-form__level">
          <Icon name={sel.level === "campaign" ? "campaign" : sel.level === "adSet" ? "adset" : "ad"} />
          {t(sel.level === "campaign" ? platform.levels.campaign : sel.level === "adSet" ? platform.levels.adSet : platform.levels.ad)}
          {(() => {
            const on = sel.level === "campaign" ? draft.on : sel.level === "ad" ? !!ad?.on : !!set?.on;
            const toggle = (v: boolean) => {
              if (sel.level === "campaign") onChange({ ...draft, on: v });
              else if (sel.level === "ad" && set && ad) updateSet(sel.s, { ...set, ads: set.ads.map((x, k) => (k === sel.a ? { ...x, on: v } : x)) });
              else if (set) updateSet(sel.s, { ...set, on: v });
            };
            return (
              <label className="ads-form__onoff">
                <span>{on ? t("Włączone") : t("Wyłączone")}</span>
                <Toggle label={sel.level === "campaign" ? t("Włącz lub wyłącz: kampania") : sel.level === "adSet" ? t("Włącz lub wyłącz: zestaw reklam") : t("Włącz lub wyłącz: reklama")} on={on} onChange={toggle} />
              </label>
            );
          })()}
        </div>
        <LooseIssues issues={loose} />
        {sel.level === "campaign" && <CampaignForm value={draft} onChange={onChange} issues={issues} base="" platform={platform} scenario={scenario} campaign={draft} onChangeObjective={onChangeObjective} />}
        {sel.level === "adSet" && set && <AdSetForm value={set} onChange={(v) => updateSet(sel.s, v)} issues={issues} base={`adSets.${sel.s}`} platform={platform} scenario={scenario} campaign={draft} />}
        {sel.level === "ad" && set && ad && (
          <AdForm value={ad} onChange={(v) => updateSet(sel.s, { ...set, ads: set.ads.map((x, k) => (k === sel.a ? v : x)) })} issues={issues} base={`adSets.${sel.s}.ads.${sel.a}`} platform={platform} scenario={scenario} campaign={draft} adSet={set} />
        )}
      </div>

      <div className="ads-editor__side">
        {sel.level === "adSet" && set && <AudienceGauge adSet={set} campaign={draft} platform={platform} />}
        {sel.level === "ad" && ad && <AdPreview ad={ad} platform={platform} page={ad.identity} />}
        {sel.level === "campaign" && (
          <aside className="ads-side">
            <CampaignScore campaign={draft} />
          </aside>
        )}
      </div>

      <footer className="ads-editor__bar">
        <button type="button" className="ads-btn" onClick={onClose}>
          {t("Zamknij")}
        </button>
        <span className={`ads-save ads-save--${saveState}`}>
          {saveState === "saved" ? t("Wszystkie zmiany zapisane") : saveState === "saving" ? t("Zapisywanie…") : saveState === "dirty" ? t("Niezapisane zmiany") : t("Nie udało się zapisać")}
        </span>
        <span className="ads-editor__nav">
          <button type="button" className="ads-btn" disabled={at === 0} onClick={() => onSelect(steps[at - 1])}>
            {t("Wstecz")}
          </button>
          {at < steps.length - 1 ? (
            <button type="button" className="ads-btn ads-btn--primary" onClick={() => onSelect(steps[at + 1])}>
              {t("Dalej")}
            </button>
          ) : (
            <button type="button" className="ads-btn ads-btn--publish" onClick={onReview}>
              {t("Opublikuj")}
            </button>
          )}
          {at < steps.length - 1 && (
            <button type="button" className="ads-btn ads-btn--publish" onClick={onReview}>
              {t("Opublikuj")}
            </button>
          )}
        </span>
      </footer>
    </div>
  );
}
