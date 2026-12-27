"use client";

import { useRef } from "react";
import { geoOf } from "@/lib/ads/geo";
import { plural, tx, type Lang } from "@/lib/ads/i18n";
import { parseKeyword } from "@/lib/ads/keywords";
import type { Campaign, GoogleSettings, Issue } from "@/lib/ads/model";
import { adStrength, AUDIENCES, CAMPAIGN_TYPES, CONVERSION_GOALS, FOCUS, googlePlatform, LANGUAGES, STRENGTH_LABEL } from "@/lib/ads/platforms/google";
import { objectiveOf } from "@/lib/ads/platforms/types";
import type { PublicScenario } from "@/lib/ads/scenario-types";
import { useAdsLang, useTx } from "../i18n";
import { Icon, Toggle } from "../ui";
import type { SaveState } from "../useWorkspace";
import { AdsStep } from "./AdsStep";
import { reveal, STEPS, stepLabels, stepOf, targetOf, type StepId } from "./parts";
import { AiMaxStep, BiddingStep, BudgetStep, SettingsStep } from "./steps";

const zl = (n: number) => `${n.toFixed(2).replace(".", ",")} zł`;

/**
 * Krótki opis ustawień kampanii (podsumowanie przed publikacją i panel prowadzącego) w języku `lang` (brak = polski).
 * Kolejność sekcji i wierszy jest stała: kreator mapuje „Edytuj” po pozycji (polskie nazwy z summaryRows(c)).
 */
export function summaryRows(c: Campaign, lang?: Lang): { section: string; rows: [string, string][] }[] {
  const g = c.google;
  if (!g) return [];
  const L = (pl: string) => tx(lang, pl);
  const none = tx(lang, "brak");
  const focus = FOCUS.find((f) => f.id === g.focus);
  const target =
    g.target === null
      ? ""
      : g.focus === "conversions"
        ? ` ${tx(lang, "(docelowy CPA: {amount})", { amount: zl(g.target) })}`
        : g.focus === "conversion_value"
          ? ` ${tx(lang, "(docelowy ROAS: {pct}%)", { pct: g.target })}`
          : g.focus === "impression_share"
            ? ` (${g.target}%)`
            : "";
  const keywords = c.adSets.flatMap((s) => s.keywords ?? []);
  const kinds = (m: string) => keywords.filter((k) => parseKeyword(k)?.match === m).length;
  const sched = g.schedule
    ? `${plural(lang, g.schedule.days.length, "{n} dzień", "{n} dni", "{n} dni")}, ${g.schedule.from}:00–${g.schedule.to}:00`
    : tx(lang, "cała doba");
  return [
    {
      section: tx(lang, "Przegląd"),
      rows: [
        [tx(lang, "Typ kampanii"), L(CAMPAIGN_TYPES[0].label)],
        [tx(lang, "Cel"), L(objectiveOf(googlePlatform, c.objective)?.label ?? "—")],
        [tx(lang, "Cele konwersji"), g.conversionGoals.map((id) => L(CONVERSION_GOALS.find((x) => x.id === id)?.label ?? id)).join(", ") || none],
      ],
    },
    {
      section: tx(lang, "Stawki"),
      rows: [[tx(lang, "Stawki"), `${focus ? L(focus.strategy) : g.focus}${target}${g.maxCpc ? ` · ${tx(lang, "limit CPC {amount}", { amount: zl(g.maxCpc) })}` : ""}`]],
    },
    {
      section: tx(lang, "Ustawienia kampanii"),
      rows: [
        [tx(lang, "Sieci"), [tx(lang, "Sieć wyszukiwania Google"), g.searchPartners ? tx(lang, "partnerzy wyszukiwania") : "", g.display ? tx(lang, "sieć reklamowa") : ""].filter(Boolean).join(", ")],
        [
          tx(lang, "Lokalizacje"),
          `${g.locations.map((l) => `${geoOf(l.id)?.label ?? l.id}${l.radiusKm ? ` (+${l.radiusKm} km)` : ""}`).join(", ") || none} · ${g.locationMode === "presence" ? tx(lang, "obecność") : tx(lang, "obecność lub zainteresowanie")}`,
        ],
        [tx(lang, "Języki"), g.languages.map((id) => L(LANGUAGES.find((l) => l.id === id)?.label ?? id)).join(", ") || none],
        [
          tx(lang, "Odbiorcy"),
          g.audiences.length ? `${g.audiences.map((id) => L(AUDIENCES.find((a) => a.id === id)?.label ?? id)).join(", ")} · ${g.audienceMode === "observation" ? tx(lang, "obserwacja") : tx(lang, "kierowanie")}` : none,
        ],
        [tx(lang, "Harmonogram i daty"), `${sched} · ${g.end ? tx(lang, "od {start} do {end}", { start: g.start, end: g.end }) : tx(lang, "od {start}, bez daty zakończenia", { start: g.start })}`],
        [tx(lang, "Śledzenie"), `${g.autoTagging ? tx(lang, "automatyczne tagowanie") : tx(lang, "bez automatycznego tagowania")}${g.urlSuffix ? ` · ${tx(lang, "sufiks: {suffix}", { suffix: g.urlSuffix })}` : ""}`],
        [tx(lang, "AI Max"), g.aiMax ? tx(lang, "włączony") : tx(lang, "wyłączony")],
      ],
    },
    {
      section: tx(lang, "Słowa kluczowe i reklamy"),
      rows: [
        [tx(lang, "Grupy reklam"), c.adSets.map((s) => `${s.name}${s.on ? "" : ` ${tx(lang, "(wstrzymana)")}`}`).join(", ") || none],
        [
          tx(lang, "Słowa kluczowe"),
          tx(lang, "{n} (przybliżone: {broad}, do wyrażenia: {phrase}, ścisłe: {exact})", { n: keywords.length, broad: kinds("broad"), phrase: kinds("phrase"), exact: kinds("exact") }),
        ],
        [tx(lang, "Wykluczające słowa kluczowe"), g.negatives.length ? g.negatives.join(", ") : none],
        [tx(lang, "Reklamy"), c.adSets.flatMap((s) => s.ads.map((a) => L(STRENGTH_LABEL[adStrength(a.rsa, s.keywords ?? []).level]))).map((x, i) => `${i + 1}: ${x}`).join(" · ") || none],
        [
          tx(lang, "Zasoby"),
          tx(lang, "linki do podstron: {sitelinks}, objaśnienia: {callouts}, rozszerzenie informacji: {snippet}, połączenie: {phone}", {
            sitelinks: g.sitelinks.length,
            callouts: g.callouts.length,
            snippet: g.snippet ? tx(lang, "tak") : tx(lang, "nie"),
            phone: g.phone || none,
          }),
        ],
      ],
    },
    { section: tx(lang, "Budżet"), rows: [[tx(lang, "Budżet"), c.budget?.amount ? tx(lang, "{amount}/dzień", { amount: zl(c.budget.amount) }) : none]] },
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

function Review({ best, draft, issues, onGo, onChange, onPublish, busy, publishes }: { best?: boolean; draft: Campaign; issues: Issue[]; onGo: (s: StepId, target?: string | null) => void; onChange: (c: Campaign) => void; onPublish: () => void; busy: boolean; publishes: number }) {
  const t = useTx();
  const lang = useAdsLang();
  // Wiersze w języku gracza; „Edytuj” prowadzi według polskich nazw z tej samej pozycji (summaryRows bez języka).
  const rowsPl = summaryRows(draft);
  const rows = summaryRows(draft, lang);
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
          {t("Stan kampanii")}
        </button>
      );
    }
    if (st !== "review") {
      return (
        <button type="button" className="gg-link" onClick={() => onGo(st, targetOf(i.path, draft))}>
          {stepLabels(t)[st]}
        </button>
      );
    }
    if (i.path !== "name") return null;
    return (
      <button type="button" className="gg-link" onClick={() => (nameRef.current?.scrollIntoView({ block: "center" }), nameRef.current?.focus())}>
        {t("Nazwa kampanii")}
      </button>
    );
  };
  return (
    <>
      <h1 className="gg-h1">{errors.length ? t("Popraw błędy, zanim opublikujesz kampanię") : t("Kampania gotowa do publikacji")}</h1>
      {(errors.length > 0 || warnings.length > 0) && (
        <section className="gg-card">
          <div className="gg-card__head">{errors.length ? t("Błędy ({errors}) i rekomendacje ({warnings})", { errors: errors.length, warnings: warnings.length }) : t("Rekomendacje ({n})", { n: warnings.length })}</div>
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
        <h3>{t("Przegląd")}</h3>
        <dl>
          <div>
            <dt>{t("Nazwa kampanii")}</dt>
            <dd>
              <input ref={nameRef} maxLength={200} className={`gg-input${issues.some((i) => i.path === "name") ? " is-error" : ""}`} aria-label={t("Nazwa kampanii")} value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} />
            </dd>
            <span />
          </div>
          <div ref={stateRef}>
            <dt>{t("Stan kampanii")}</dt>
            <dd className="gg-row" style={{ gap: 10 }}>
              <Toggle on={draft.on} onChange={(on) => onChange({ ...draft, on })} label={t("Włącz albo wstrzymaj kampanię")} />
              {draft.on ? t("Włączona") : t("Wstrzymana: po publikacji nic się nie wyświetli")}
            </dd>
            <span />
          </div>
          {rows[0]?.rows.map(([k, v], ri) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
              {rowsPl[0]?.rows[ri]?.[0] === "Cele konwersji" ? (
                <button type="button" className="gg-link" onClick={() => onGo("bidding", "google.conversionGoals")}>
                  {t("Edytuj")}
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </dl>
        {rows
          .slice(1)
          .map((sec, si) => (
            <div key={sec.section}>
              <h3>{sec.section}</h3>
              <dl>
                {sec.rows.map(([k, v], ri) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                    <button type="button" className="gg-link" onClick={() => onGo(...editTarget(rowsPl[si + 1]?.section ?? "", rowsPl[si + 1]?.rows[ri]?.[0] ?? ""))}>
                      {t("Edytuj")}
                    </button>
                  </div>
                ))}
              </dl>
            </div>
          ))}
      </div>
      <p className="gg-help">
        {t("Publikacja nr {n}: {points}. Ocena liczy się z ustawień, wyniki z 7 dni emisji zobaczysz w tabelach.", {
          n: publishes + 1,
          points: publishes === 0 ? t("pełna pula punktów") : t("maks. {pct}% punktów", { pct: Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100) }),
        })}{" "}
        {best && publishes > 0 && t("Liczy się Twój najlepszy wynik: słabsza publikacja nie odbiera punktów.")}
      </p>
      <div className="gg-row">
        <button type="button" className="gg-btn gg-btn--primary" disabled={busy || errors.length > 0} onClick={onPublish}>
          {busy ? t("Publikowanie…") : t("Opublikuj kampanię")}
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
  best,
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
  best?: boolean;
}) {
  const t = useTx();
  const steps = stepLabels(t);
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
      <nav className="gg-steps" aria-label={t("Kroki tworzenia kampanii")}>
        <div className="gg-steps__campaign">
          {t("Kampania w sieci wyszukiwania")}
          <strong>{draft.name || t("Nowa kampania")}</strong>
        </div>
        {STEPS.map((s, i) => (
          <button key={s.id} type="button" className={`gg-step${s.id === step ? " is-active" : ""}${s.id !== "review" && errorIn(s.id) ? " is-error" : i < at ? " is-done" : ""}`} aria-current={s.id === step ? "step" : undefined} onClick={() => go(s.id)}>
            <span className="gg-step__icon">{s.id !== "review" && errorIn(s.id) ? "!" : i < at ? <Icon name="check" size={13} /> : i + 1}</span>
            {steps[s.id]}
          </button>
        ))}
      </nav>
      <div className="gg-wizard__page" key={`${step}:${target ?? ""}`}>
        {step === "bidding" && <BiddingStep {...props} />}
        {step === "settings" && <SettingsStep {...props} />}
        {step === "aimax" && <AiMaxStep {...props} />}
        {step === "ads" && <AdsStep {...props} />}
        {step === "budget" && <BudgetStep {...props} />}
        {step === "review" && <Review best={best} draft={draft} issues={issues} onGo={go} onChange={onChange} onPublish={onPublish} busy={busy} publishes={publishes} />}
        <div className="gg-wizard__bar">
          <span className={`ads-save ads-save--${saveState}`}>
            {saveState === "saved" ? t("Wersja robocza zapisana") : saveState === "saving" ? t("Zapisywanie…") : saveState === "dirty" ? t("Niezapisane zmiany") : t("Nie udało się zapisać")}
          </span>
          <button type="button" className="gg-btn" onClick={onExit}>
            {t("Zamknij")}
          </button>
          {at > 0 && (
            <button type="button" className="gg-btn gg-btn--outline" onClick={() => go(STEPS[at - 1].id)}>
              {t("Wstecz")}
            </button>
          )}
          {at < STEPS.length - 1 && (
            <button type="button" className="gg-btn gg-btn--primary" onClick={() => go(STEPS[at + 1].id)}>
              {t("Dalej")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
