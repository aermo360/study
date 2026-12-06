"use client";

import { useEffect, useRef } from "react";
import { duplicateAd, duplicateAdSet, emptyAd, newId } from "@/lib/ads/draft";
import { emptyLeadForm } from "@/lib/ads/linkedin-audience";
import type { Ad, AdSet, Campaign, Issue } from "@/lib/ads/model";
import type { PlatformDef } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { useTx } from "../i18n";
import type { Selection } from "../meta/Editor";
import { Icon, Unavailable } from "../ui";
import type { SaveState } from "../useWorkspace";
import { LinkedInPreview } from "./AdPreview";
import { LinkedInAudiencePanel } from "./AudiencePanel";
import { LI_MAX_ADS, LI_MAX_SETS } from "./CampaignTable";
import { AdForm, AdGroupForm, CampaignForm } from "./forms";

function order(c: Campaign): Selection[] {
  return [{ level: "campaign" }, ...c.adSets.flatMap((s, i): Selection[] => [{ level: "adSet", s: i }, ...s.ads.map((_, j): Selection => ({ level: "ad", s: i, a: j }))])];
}

const same = (a: Selection, b: Selection) => JSON.stringify(a) === JSON.stringify(b);

/** Nowa reklama LinkedIn: pojedynczy obraz ze strony firmy; w grupie z formularzem od razu pusty formularz. */
export function newLinkedInAd(identity: string, set?: AdSet, campaignName = ""): Ad {
  const a: Ad = { ...emptyAd(newId("a"), identity), format: "single", cta: "learn_more" };
  return set?.conversionLocation === "lead_form" ? { ...a, leadForm: set.ads.find((x) => x.leadForm)?.leadForm ?? emptyLeadForm(`${campaignName || identity} | formularz`) } : a;
}

/** Kreator LinkedIn: struktura po lewej (kampania → grupy reklam → reklamy), formularz, podgląd albo szacunek po prawej. */
export function LinkedInEditor({
  draft,
  onChange,
  issues,
  platform,
  scenario,
  selection,
  onSelect,
  saveState,
  focus,
  onClose,
  onReview,
  onChangeObjective,
}: {
  draft: Campaign;
  onChange: (c: Campaign) => void;
  issues: Issue[];
  platform: PlatformDef;
  scenario: PublicScenario;
  selection: Selection;
  onSelect: (s: Selection) => void;
  saveState: SaveState;
  focus?: { message: string; level: "error" | "warning"; n: number } | null;
  onClose: () => void;
  onReview: () => void;
  onChangeObjective: () => void;
}) {
  const t = useTx();
  const go = (next: Selection) => {
    onSelect(next);
    window.scrollTo({ top: 0 });
  };
  const hasIssue = (prefix: string) => issues.some((i) => i.level === "error" && (prefix === "" ? !i.path.startsWith("adSets.") : i.path === prefix || i.path.startsWith(`${prefix}.`)));
  const steps = order(draft);
  const at = Math.max(0, steps.findIndex((s) => same(s, selection)));
  const sel = steps[at] ?? { level: "campaign" };
  const set = sel.level !== "campaign" ? draft.adSets[sel.s] : undefined;
  const ad = sel.level === "ad" && set ? set.ads[sel.a] : undefined;
  const updateSet = (i: number, v: Campaign["adSets"][number]) => onChange({ ...draft, adSets: draft.adSets.map((x, j) => (j === i ? v : x)) });
  const setsFull = draft.adSets.length >= LI_MAX_SETS;
  const setOn = (on: boolean) => (sel.level === "campaign" ? onChange({ ...draft, on }) : sel.level === "ad" && set && ad ? updateSet(sel.s, { ...set, ads: set.ads.map((x, k) => (k === sel.a ? { ...x, on } : x)) }) : set && updateSet(sel.s, { ...set, on }));
  const isOn = sel.level === "campaign" ? draft.on : sel.level === "ad" ? !!ad?.on : !!set?.on;

  // „Przejdź” z okna publikacji: przewiń formularz do komunikatu (albo pierwszego błędu) i ustaw na nim fokus.
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus || !form.current) return;
    const kind = focus.level === "error" ? "error" : "warn";
    const msgs = [...form.current.querySelectorAll<HTMLElement>(`.ads-field__msg--${kind}`)];
    const el = msgs.find((m) => m.textContent?.includes(focus.message)) ?? msgs[0];
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    const box = el.closest(".ads-field, .rd-card");
    (box?.querySelector<HTMLElement>("input, select, textarea") ?? box?.querySelector<HTMLElement>("button:not(.ads-tip__btn)"))?.focus({ preventScroll: true });
  }, [focus]);

  return (
    <div className="ads-editor rd-editor li-editor">
      <nav className="ads-tree rd-steps" aria-label={t("Struktura kampanii")}>
        <button type="button" className={`ads-tree__item${sel.level === "campaign" ? " is-active" : ""}`} onClick={() => onSelect({ level: "campaign" })}>
          <Icon name="campaign" />
          <span className="ads-tree__name">{draft.name || t("Kampania")}</span>
          {hasIssue("") && <span className="ads-dot" aria-label={t("Błędy")} />}
        </button>
        {draft.adSets.map((s, i) => (
          <div key={s.id} className="ads-tree__group">
            <div className={`ads-tree__item ads-tree__item--set${sel.level === "adSet" && sel.s === i ? " is-active" : ""}`}>
              <button type="button" className="ads-tree__main" onClick={() => onSelect({ level: "adSet", s: i })}>
                <Icon name="adset" />
                <span className="ads-tree__name">{s.name || t("Grupa reklam")}</span>
                {!s.on && <small className="ads-muted">{t("wył.")}</small>}
                {hasIssue(`adSets.${i}`) && <span className="ads-dot" aria-label={t("Błędy")} />}
              </button>
              <span className="ads-tree__tools">
                {setsFull ? (
                  <Unavailable className="ads-iconbtn" label={t("Duplikuj grupę reklam")} why={t("Kampania może mieć najwyżej {max} grup reklam.", { max: LI_MAX_SETS })}>
                    <Icon name="copy" size={14} />
                  </Unavailable>
                ) : (
                  <button type="button" className="ads-iconbtn" title={t("Duplikuj grupę reklam")} aria-label={t("Duplikuj grupę reklam")} onClick={() => (onChange({ ...draft, adSets: [...draft.adSets.slice(0, i + 1), duplicateAdSet(s, newId), ...draft.adSets.slice(i + 1)] }), onSelect({ level: "adSet", s: i + 1 }))}>
                    <Icon name="copy" size={14} />
                  </button>
                )}
                {draft.adSets.length > 1 && (
                  <button type="button" className="ads-iconbtn" title={t("Usuń grupę reklam")} aria-label={t("Usuń grupę reklam")} onClick={() => window.confirm(t("Usunąć grupę reklam „{name}” razem z reklamami?", { name: s.name || t("bez nazwy") })) && (onChange({ ...draft, adSets: draft.adSets.filter((_, j) => j !== i) }), onSelect({ level: "campaign" }))}>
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
                  {s.ads.length >= LI_MAX_ADS ? (
                    <Unavailable className="ads-iconbtn" label={t("Duplikuj reklamę")} why={t("Grupa reklam może mieć najwyżej {max} reklam.", { max: LI_MAX_ADS })}>
                      <Icon name="copy" size={14} />
                    </Unavailable>
                  ) : (
                    <button type="button" className="ads-iconbtn" title={t("Duplikuj reklamę")} aria-label={t("Duplikuj reklamę")} onClick={() => (updateSet(i, { ...s, ads: [...s.ads.slice(0, j + 1), duplicateAd(a, newId), ...s.ads.slice(j + 1)] }), onSelect({ level: "ad", s: i, a: j + 1 }))}>
                      <Icon name="copy" size={14} />
                    </button>
                  )}
                  {s.ads.length > 1 && (
                    <button type="button" className="ads-iconbtn" title={t("Usuń reklamę")} aria-label={t("Usuń reklamę")} onClick={() => (updateSet(i, { ...s, ads: s.ads.filter((_, k) => k !== j) }), onSelect({ level: "adSet", s: i }))}>
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </span>
              </div>
            ))}
            {s.ads.length >= LI_MAX_ADS ? (
              <Unavailable className="ads-tree__add" why={t("Grupa reklam może mieć najwyżej {max} reklam. Usuń albo wyłącz którąś z istniejących.", { max: LI_MAX_ADS })}>
                <Icon name="plus" size={13} /> {t("Nowa reklama")}
              </Unavailable>
            ) : (
              <button type="button" className="ads-tree__add" onClick={() => (updateSet(i, { ...s, ads: [...s.ads, newLinkedInAd(scenario.client.page, s, draft.name)] }), onSelect({ level: "ad", s: i, a: s.ads.length }))}>
                <Icon name="plus" size={13} /> {t("Nowa reklama")}
              </button>
            )}
          </div>
        ))}
        {setsFull ? (
          <Unavailable className="ads-tree__add" why={t("Kampania może mieć najwyżej {max} grup reklam. Usuń albo wyłącz którąś z istniejących.", { max: LI_MAX_SETS })}>
            <Icon name="plus" size={13} /> {t("Nowa grupa reklam")}
          </Unavailable>
        ) : (
          <button
            type="button"
            className="ads-tree__add"
            title={t("Nowa grupa powstaje jako kopia ostatniej: zmień w niej to, co ma się różnić.")}
            onClick={() => {
              const src = draft.adSets[draft.adSets.length - 1];
              if (!src) return;
              onChange({ ...draft, adSets: [...draft.adSets, duplicateAdSet(src, newId)] });
              onSelect({ level: "adSet", s: draft.adSets.length });
            }}
          >
            <Icon name="plus" size={13} /> {t("Nowa grupa reklam")}
          </button>
        )}
      </nav>

      <div className="ads-form rd-form" key={JSON.stringify(sel)} ref={form}>
        <div className="ads-form__level">
          {sel.level === "campaign" ? t("Kampania") : sel.level === "adSet" ? t("Grupa reklam") : t("Reklama")}
          <label className="ads-form__onoff">
            <span>{isOn ? t("Wł.") : t("Wył.")}</span>
            <input type="checkbox" checked={isOn} onChange={(e) => setOn(e.target.checked)} aria-label={t("Włączone")} />
          </label>
        </div>
        {sel.level === "campaign" && <CampaignForm value={draft} onChange={onChange} issues={issues} base="" platform={platform} scenario={scenario} campaign={draft} onChangeObjective={onChangeObjective} />}
        {sel.level === "adSet" && set && <AdGroupForm value={set} onChange={(v) => updateSet(sel.s, v)} onBidStrategy={(bidStrategy) => onChange({ ...draft, bidStrategy })} issues={issues} base={`adSets.${sel.s}`} platform={platform} scenario={scenario} campaign={draft} />}
        {sel.level === "ad" && set && ad && <AdForm value={ad} onChange={(v) => updateSet(sel.s, { ...set, ads: set.ads.map((x, k) => (k === sel.a ? v : x)) })} issues={issues} base={`adSets.${sel.s}.ads.${sel.a}`} platform={platform} scenario={scenario} campaign={draft} adSet={set} />}
      </div>

      <div className="ads-editor__side">
        {sel.level === "adSet" && set && <LinkedInAudiencePanel adSet={set} campaign={draft} platform={platform} />}
        {sel.level === "ad" && ad && set && <LinkedInPreview ad={ad} adSet={set} platform={platform} />}
        {sel.level === "campaign" && (
          <aside className="ads-side">
            <div className="rd-card rd-side">
              <h4>{t("Zanim przejdziesz dalej")}</h4>
              <ul className="ads-tips">
                <li>{t("Na LinkedIn płacisz drogo za wyświetlenie, ale wybierasz ludzi po stanowisku, poziomie w hierarchii i firmie. Kieruj na tych, którzy decydują o zakupie.")}</li>
                <li>{t("Dwa ustawienia są domyślnie włączone: rozszerzenie grupy odbiorców i Sieć odbiorców LinkedIn. Przy precyzyjnym B2B zwykle je wyłączasz.")}</li>
                <li>{t("Formularz w LinkedIn wypełnia się danymi z profilu. Każde dodatkowe pole i pytanie zmniejsza liczbę wysłanych formularzy.")}</li>
              </ul>
            </div>
          </aside>
        )}
      </div>

      <footer className="ads-editor__bar rd-bar">
        <button type="button" className="rd-btn rd-btn--ghost" onClick={onClose}>
          {t("Zakończ")}
        </button>
        <span className={`ads-save ads-save--${saveState}`}>
          {saveState === "saved" ? t("Wersja robocza zapisana") : saveState === "saving" ? t("Zapisywanie…") : saveState === "dirty" ? t("Niezapisane zmiany") : t("Nie udało się zapisać")}
        </span>
        <span className="ads-editor__nav">
          <button type="button" className="rd-btn rd-btn--ghost" disabled={at === 0} onClick={() => go(steps[at - 1])}>
            {t("Wstecz")}
          </button>
          {at < steps.length - 1 && (
            <button type="button" className="rd-btn rd-btn--outline" onClick={() => go(steps[at + 1])}>
              {t("Dalej")}
            </button>
          )}
          <button type="button" className="rd-btn rd-btn--primary" onClick={onReview}>
            {t("Uruchom kampanię")}
          </button>
        </span>
      </footer>
    </div>
  );
}
