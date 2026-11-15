"use client";

import { useRef } from "react";
import { geoOf } from "@/lib/ads/geo";
import { parseKeyword } from "@/lib/ads/keywords";
import type { Campaign, GoogleSettings, Issue } from "@/lib/ads/model";
import { adStrength, AUDIENCES, CAMPAIGN_TYPES, CONVERSION_GOALS, FOCUS, googlePlatform, LANGUAGES, STRENGTH_LABEL } from "@/lib/ads/platforms/google";
import { objectiveOf } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { Icon, Toggle } from "../ui";
import type { SaveState } from "../useWorkspace";
import { AdsStep } from "./AdsStep";
import { reveal, STEPS, stepOf, targetOf, type StepId } from "./parts";
import { AiMaxStep, BiddingStep, BudgetStep, SettingsStep } from "./steps";

const zl = (n: number) => `${n.toFixed(2).replace(".", ",")} zł`;

/** Krótki opis ustawień kampanii (podsumowanie przed publikacją i panel prowadzącego). */
export function summaryRows(c: Campaign): { section: string; rows: [string, string][] }[] {
  const g = c.google;
  if (!g) return [];
  const focus = FOCUS.find((f) => f.id === g.focus);
  const target = g.target === null ? "" : g.focus === "conversions" ? ` (docelowy CPA: ${zl(g.target)})` : g.focus === "conversion_value" ? ` (docelowy ROAS: ${g.target}%)` : g.focus === "impression_share" ? ` (${g.target}%)` : "";
  const keywords = c.adSets.flatMap((s) => s.keywords ?? []);
  const kinds = (m: string) => keywords.filter((k) => parseKeyword(k)?.match === m).length;
  return [
    {
      section: "Przegląd",
      rows: [
        ["Typ kampanii", CAMPAIGN_TYPES[0].label],
        ["Cel", objectiveOf(googlePlatform, c.objective)?.label ?? "—"],
        ["Cele konwersji", g.conversionGoals.map((id) => CONVERSION_GOALS.find((x) => x.id === id)?.label ?? id).join(", ") || "brak"],
      ],
    },
    {
      section: "Stawki",
      rows: [["Stawki", `${focus?.strategy ?? g.focus}${target}${g.maxCpc ? ` · limit CPC ${zl(g.maxCpc)}` : ""}`]],
    },
    {
      section: "Ustawienia kampanii",
      rows: [
        ["Sieci", ["Sieć wyszukiwania Google", g.searchPartners ? "partnerzy wyszukiwania" : "", g.display ? "sieć reklamowa" : ""].filter(Boolean).join(", ")],
        ["Lokalizacje", `${g.locations.map((l) => `${geoOf(l.id)?.label ?? l.id}${l.radiusKm ? ` (+${l.radiusKm} km)` : ""}`).join(", ") || "brak"} · ${g.locationMode === "presence" ? "obecność" : "obecność lub zainteresowanie"}`],
        ["Języki", g.languages.map((id) => LANGUAGES.find((l) => l.id === id)?.label ?? id).join(", ") || "brak"],
        ["Odbiorcy", g.audiences.length ? `${g.audiences.map((id) => AUDIENCES.find((a) => a.id === id)?.label ?? id).join(", ")} · ${g.audienceMode === "observation" ? "obserwacja" : "kierowanie"}` : "brak"],
        ["Harmonogram i daty", `${g.schedule ? `${g.schedule.days.length} dni, ${g.schedule.from}:00–${g.schedule.to}:00` : "cała doba"} · od ${g.start}${g.end ? ` do ${g.end}` : ", bez daty zakończenia"}`],
        ["Śledzenie", `${g.autoTagging ? "automatyczne tagowanie" : "bez automatycznego tagowania"}${g.urlSuffix ? ` · sufiks: ${g.urlSuffix}` : ""}`],
        ["AI Max", g.aiMax ? "włączony" : "wyłączony"],
      ],
    },
    {
      section: "Słowa kluczowe i reklamy",
      rows: [
        ["Grupy reklam", c.adSets.map((s) => `${s.name}${s.on ? "" : " (wstrzymana)"}`).join(", ") || "brak"],
        ["Słowa kluczowe", `${keywords.length} (przybliżone: ${kinds("broad")}, do wyrażenia: ${kinds("phrase")}, ścisłe: ${kinds("exact")})`],
        ["Wykluczające słowa kluczowe", g.negatives.length ? g.negatives.join(", ") : "brak"],
        ["Reklamy", c.adSets.flatMap((s) => s.ads.map((a) => STRENGTH_LABEL[adStrength(a.rsa, s.keywords ?? []).level])).map((x, i) => `${i + 1}: ${x}`).join(" · ") || "brak"],
        ["Zasoby", `linki do podstron: ${g.sitelinks.length}, objaśnienia: ${g.callouts.length}, rozszerzenie informacji: ${g.snippet ? "tak" : "nie"}, połączenie: ${g.phone || "brak"}`],
      ],
    },
    { section: "Budżet", rows: [["Budżet", c.budget?.amount ? `${zl(c.budget.amount)}/dzień` : "brak"]] },
  ];
}

/** Dokąd prowadzi „Edytuj” przy wierszu podsumowania: krok kreatora i karta w nim. */
function editTarget(section: string, row: string): [StepId, string | null] {
  if (section === "Stawki") return ["bidding", "google.focus"];
  if (section === "Budżet") return ["budget", null];
  if (section === "Ustawienia kampanii") {
    const card: Record<string, string> = { Sieci: "display", Lokalizacje: "locations", Języki: "languages", Odbiorcy: "audiences", "Harmonogram i daty": "schedule", Śledzenie: "urlSuffix" };
    return row === "AI Max" ? ["aimax", null] : ["settings", card[row] ? `google.${card[row]}` : null];
  }
  if (row === "Wykluczające słowa kluczowe") return ["ads", "google.negatives"];
  if (row === "Zasoby") return ["ads", "google.sitelinks"];
  return ["ads", null];
}

function Review({ draft, issues, onGo, onChange, onPublish, busy, publishes }: { draft: Campaign; issues: Issue[]; onGo: (s: StepId, target?: string | null) => void; onChange: (c: Campaign) => void; onPublish: () => void; busy: boolean; publishes: number }) {
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const nameRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<HTMLDivElement>(null);
  /** Link przy błędzie: pola z tej strony dostają fokus, reszta przenosi do kroku i przewija do karty, grupy albo reklamy. */
  const link = (i: Issue) => {
    const st = stepOf(i.path);
    // „Nic się nie wyświetli” przy wstrzymanej kampanii: przełącznik stanu kampanii jest na tej stronie.
    if (i.path === "adSets" && !draft.on) {
      return (
        <button type="button" className="gg-link" onClick={() => (stateRef.current?.scrollIntoView({ block: "center" }), stateRef.current?.querySelector("button")?.focus())}>
          Stan kampanii
        </button>
      );
    }
    if (st !== "review") {
      return (
        <button type="button" className="gg-link" onClick={() => onGo(st, targetOf(i.path, draft))}>
          {STEPS.find((s) => s.id === st)?.label}
        </button>
      );
    }
    if (i.path !== "name") return null;
    return (
      <button type="button" className="gg-link" onClick={() => (nameRef.current?.scrollIntoView({ block: "center" }), nameRef.current?.focus())}>
        Nazwa kampanii
      </button>
    );
  };
  return (
    <>
      <h1 className="gg-h1">{errors.length ? "Popraw błędy, zanim opublikujesz kampanię" : "Kampania gotowa do publikacji"}</h1>
      {(errors.length > 0 || warnings.length > 0) && (
        <section className="gg-card">
          <div className="gg-card__head">{errors.length ? `Błędy (${errors.length}) i rekomendacje (${warnings.length})` : `Rekomendacje (${warnings.length})`}</div>
          <div className="gg-card__body">
            <ul className="gg-issues">
              {[...errors, ...warnings].map((i, k) => (
                <li key={k} className={i.level === "error" ? "is-error" : "is-warning"}>
                  <Icon name={i.level === "error" ? "error" : "warn"} size={16} />
                  <span>{i.message}</span>
                  {link(i)}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <div className="gg-review">
        <h3>Przegląd</h3>
        <dl>
          <div>
            <dt>Nazwa kampanii</dt>
            <dd>
              <input ref={nameRef} maxLength={200} className={`gg-input${issues.some((i) => i.path === "name") ? " is-error" : ""}`} aria-label="Nazwa kampanii" value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} />
            </dd>
            <span />
          </div>
          <div ref={stateRef}>
            <dt>Stan kampanii</dt>
            <dd className="gg-row" style={{ gap: 10 }}>
              <Toggle on={draft.on} onChange={(on) => onChange({ ...draft, on })} label="Włącz albo wstrzymaj kampanię" />
              {draft.on ? "Włączona" : "Wstrzymana: po publikacji nic się nie wyświetli"}
            </dd>
            <span />
          </div>
          {summaryRows(draft)[0]?.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
              {k === "Cele konwersji" ? (
                <button type="button" className="gg-link" onClick={() => onGo("bidding", "google.conversionGoals")}>
                  Edytuj
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </dl>
        {summaryRows(draft)
          .slice(1)
          .map((sec) => (
            <div key={sec.section}>
              <h3>{sec.section}</h3>
              <dl>
                {sec.rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                    <button type="button" className="gg-link" onClick={() => onGo(...editTarget(sec.section, k))}>
                      Edytuj
                    </button>
                  </div>
                ))}
              </dl>
            </div>
          ))}
      </div>
      <p className="gg-help">
        Publikacja nr {publishes + 1}: {publishes === 0 ? "pełna pula punktów" : `maks. ${Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100)}% punktów`}. Ocena liczy się z ustawień, wyniki z 7 dni emisji zobaczysz w tabelach.
      </p>
      <div className="gg-row">
        <button type="button" className="gg-btn gg-btn--primary" disabled={busy || errors.length > 0} onClick={onPublish}>
          {busy ? "Publikowanie…" : "Opublikuj kampanię"}
        </button>
      </div>
    </>
  );
}

/** Kreator kampanii w sieci wyszukiwania: lista kroków po lewej, karty sekcji, „Dalej” i podsumowanie. */
export function Wizard({
  draft,
  onChange,
  issues,
  scenario,
  step,
  target,
  onStep,
  saveState,
  onExit,
  onPublish,
  busy,
  publishes,
}: {
  draft: Campaign;
  onChange: (c: Campaign) => void;
  issues: Issue[];
  scenario: PublicScenario;
  step: StepId;
  target: string | null;
  onStep: (s: StepId, target: string | null) => void;
  saveState: SaveState;
  onExit: () => void;
  onPublish: () => void;
  busy: boolean;
  publishes: number;
}) {
  const g = draft.google!;
  const setG = (patch: Partial<GoogleSettings>) => onChange({ ...draft, google: { ...g, ...patch } });
  const at = STEPS.findIndex((s) => s.id === step);
  const go = (s: StepId, t: string | null = null) => {
    onStep(s, t);
    reveal(t);
  };
  const errorIn = (s: StepId) => issues.some((i) => i.level === "error" && stepOf(i.path) === s);
  const props = { draft, g, setG, issues, scenario, onChange, target };
  return (
    <div className="gg-wizard">
      <nav className="gg-steps" aria-label="Kroki tworzenia kampanii">
        <div className="gg-steps__campaign">
          Kampania w sieci wyszukiwania
          <strong>{draft.name || "Nowa kampania"}</strong>
        </div>
        {STEPS.map((s, i) => (
          <button key={s.id} type="button" className={`gg-step${s.id === step ? " is-active" : ""}${s.id !== "review" && errorIn(s.id) ? " is-error" : i < at ? " is-done" : ""}`} aria-current={s.id === step ? "step" : undefined} onClick={() => go(s.id)}>
            <span className="gg-step__icon">{s.id !== "review" && errorIn(s.id) ? "!" : i < at ? <Icon name="check" size={13} /> : i + 1}</span>
            {s.label}
          </button>
        ))}
      </nav>
      <div className="gg-wizard__page" key={`${step}:${target ?? ""}`}>
        {step === "bidding" && <BiddingStep {...props} />}
        {step === "settings" && <SettingsStep {...props} />}
        {step === "aimax" && <AiMaxStep {...props} />}
        {step === "ads" && <AdsStep {...props} />}
        {step === "budget" && <BudgetStep {...props} />}
        {step === "review" && <Review draft={draft} issues={issues} onGo={go} onChange={onChange} onPublish={onPublish} busy={busy} publishes={publishes} />}
        <div className="gg-wizard__bar">
          <span className={`ads-save ads-save--${saveState}`}>
            {saveState === "saved" ? "Wersja robocza zapisana" : saveState === "saving" ? "Zapisywanie…" : saveState === "dirty" ? "Niezapisane zmiany" : "Nie udało się zapisać"}
          </span>
          <button type="button" className="gg-btn" onClick={onExit}>
            Zamknij
          </button>
          {at > 0 && (
            <button type="button" className="gg-btn gg-btn--outline" onClick={() => go(STEPS[at - 1].id)}>
              Wstecz
            </button>
          )}
          {at < STEPS.length - 1 && (
            <button type="button" className="gg-btn gg-btn--primary" onClick={() => go(STEPS[at + 1].id)}>
              Dalej
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
