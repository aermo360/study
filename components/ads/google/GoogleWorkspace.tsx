"use client";

import { useMemo, useState } from "react";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import type { AdsBackend } from "../backend";
import { newId } from "@/lib/ads/draft";
import { day as dayLabel, zl } from "@/lib/ads/format";
import { parseKeyword } from "@/lib/ads/keywords";
import type { Campaign } from "@/lib/ads/model";
import { createGoogleCampaign, googlePlatform } from "@/lib/ads/platforms/google";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { Icon } from "../ui";
import { useWorkspace } from "../useWorkspace";
import { NewCampaign } from "./NewCampaign";
import { type StepId } from "./parts";
import { AdGroupsTable, AdsTable, CampaignsTable, KeywordsTable, NegativesTable, ShareCards, TermsTable, type View } from "./Tables";
import { Wizard } from "./Wizard";

const MENU: { id: View; label: string; sub?: boolean }[] = [
  { id: "overview", label: "Przegląd" },
  { id: "campaigns", label: "Kampanie" },
  { id: "adgroups", label: "Grupy reklam" },
  { id: "ads", label: "Reklamy" },
  { id: "keywords", label: "Słowa kluczowe do wyszukiwania", sub: true },
  { id: "terms", label: "Wyszukiwane hasła", sub: true },
  { id: "negatives", label: "Wykluczające słowa kluczowe", sub: true },
];

const RAIL = [
  { icon: "megaphone", label: "Kampanie", active: true },
  { icon: "goal", label: "Cele" },
  { icon: "tools", label: "Narzędzia" },
  { icon: "billing", label: "Płatności" },
  { icon: "gear", label: "Administracja" },
] as const;

/** Panel Google Ads dla jednego scenariusza: szyna z „Utwórz”, menu strony, tabele, kreator i wyniki. */
export function GoogleWorkspace({ backend, opened, rev, onBack, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const w = useWorkspace({ backend, opened, rev, onChanged });
  const { scenario: s, rounds, draft, setDraft, saveState, flush, busy, published, publishes, grade, results, message, setMessage, serverIssues, setServerIssues } = w;
  const [mode, setMode] = useState<"table" | "new" | "wizard">(!opened.published && opened.draft.google && s.kind === "brief" ? "wizard" : "table");
  const [view, setView] = useState<View>(opened.published ? "overview" : "campaigns");
  const [step, setStep] = useState<StepId>("bidding");
  const [brief, setBrief] = useState(!opened.published);

  const localIssues = useMemo(() => googlePlatform.validate(draft, s.today, () => undefined), [draft, s.today]);
  const issues = serverIssues ?? localIssues;

  // Tabela pokazuje kampanię opublikowaną (z wynikami), a przed publikacją wersję roboczą.
  const shown: Campaign | null = results && published ? results.current : draft.google ? draft : null;
  const draftOnly = !results;
  const sim = results?.sim ?? null;
  const changed = !!(results && published && !rounds && JSON.stringify(draft) !== JSON.stringify(results.current));
  const range = sim ? `${dayLabel(sim.campaign.days[0]?.date ?? s.brief.start)} – ${dayLabel(sim.campaign.days.at(-1)?.date ?? s.brief.start)}` : "Brak danych";
  const nextDay = results ? results.day + 1 : 1;
  const ended = rounds && !!results && results.day >= results.lastDay;

  const publish = async () => {
    await flush();
    if (await w.publish()) {
      setMode("table");
      setView("overview");
      setBrief(false);
      setServerIssues(null);
    }
  };

  const reset = async () => {
    const d = await w.reset();
    if (!d) return;
    setMode(d.google && s.kind === "brief" ? "wizard" : "table");
    setStep("bidding");
    setView("campaigns");
  };

  // Akcje z raportu wyszukiwanych haseł: w briefie i „napraw konto” zmieniają wersję roboczą, w rundach są decyzjami od jutra.
  const addNegative = (text: string) => {
    if (rounds && shown) return void w.decide({ day: nextDay, kind: "negative", target: shown.id, text });
    if (!draft.google || draft.google.negatives.includes(text)) return;
    setDraft({ ...draft, google: { ...draft.google, negatives: [...draft.google.negatives, text] } });
    setMessage({ kind: "info", text: `Dodano wykluczające słowo kluczowe ${text} do wersji roboczej. Opublikuj kampanię ponownie, żeby zmiana zadziałała.` });
  };
  const addKeyword = (text: string, adSetId: string) => {
    if (rounds) return void w.decide({ day: nextDay, kind: "keyword", target: adSetId, text });
    setDraft({ ...draft, adSets: draft.adSets.map((x) => (x.id === adSetId && !(x.keywords ?? []).includes(text) ? { ...x, keywords: [...(x.keywords ?? []), text] } : x)) });
    setMessage({ kind: "info", text: `Dodano słowo kluczowe ${text} do wersji roboczej. Opublikuj kampanię ponownie, żeby zmiana zadziałała.` });
  };
  const removeNegative = (raw: string) => draft.google && setDraft({ ...draft, google: { ...draft.google, negatives: draft.google.negatives.filter((x) => x !== raw) } });

  const canEdit = !rounds && !!draft.google;
  const openWizard = (st: StepId = "bidding") => {
    setServerIssues(null);
    setStep(st);
    setMode("wizard");
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={`ads-gg${brief ? " has-brief" : ""}`}>
      <header className="gg-top">
        <button type="button" className="gg-top__back" title="Wróć do listy zadań" aria-label="Wróć do listy zadań" onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={20} />
        </button>
        <span className="gg-top__brand">
          <strong>Reklamy w wyszukiwarce</strong>
          <small>panel symulacyjny</small>
        </span>
        <span className="gg-top__search">
          <Icon name="search" size={18} /> Szukaj stron lub kampanii
        </span>
        <span className="ads-toolbar__spacer" />
        {!rounds && (opened.published || published || draft.google) && (
          <button type="button" className="gg-btn" onClick={reset}>
            Zacznij od nowa
          </button>
        )}
        <button type="button" className={`gg-btn gg-btn--outline${brief ? " gg-chip--blue" : ""}`} onClick={() => setBrief((b) => !b)}>
          <Icon name="brief" size={16} /> Brief klienta
        </button>
        <span className="gg-top__account">
          <span>{s.client.name} (konto symulacyjne)</span>
          <span className="gg-top__avatar">{s.client.name.slice(0, 1)}</span>
        </span>
      </header>

      {message && (
        <div className={`ads-banner ads-banner--${message.kind}`} role="status" style={{ margin: 0, borderRadius: 0 }}>
          {message.text}
          <button type="button" className="ads-iconbtn" aria-label="Zamknij" onClick={() => setMessage(null)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      <div className={`gg-shell${mode !== "table" ? " gg-shell--wizard" : ""}`}>
        <nav className="gg-rail" aria-label="Główne menu">
          <button type="button" className="gg-rail__create" disabled={!!draft.google || rounds} onClick={() => setMode("new")} title={draft.google ? "W tym zadaniu jest jedna kampania" : "Utwórz kampanię"}>
            <span>
              <Icon name="plus" size={26} />
            </span>
            Utwórz
          </button>
          {RAIL.map((r) => (
            <span key={r.label} className={`gg-rail__item${"active" in r && r.active ? " is-active" : ""}`}>
              <i>
                <Icon name={r.icon} size={20} />
              </i>
              {r.label}
            </span>
          ))}
        </nav>

        {mode === "table" && (
          <nav className="gg-menu" aria-label="Menu kampanii">
            {MENU.slice(0, 4).map((m) => (
              <button key={m.id} type="button" className={view === m.id ? "is-active" : ""} onClick={() => setView(m.id)}>
                {m.label}
              </button>
            ))}
            <div className="gg-menu__title">Słowa kluczowe</div>
            {MENU.slice(4).map((m) => (
              <button key={m.id} type="button" className={`is-sub${view === m.id ? " is-active" : ""}`} onClick={() => setView(m.id)}>
                {m.label}
              </button>
            ))}
          </nav>
        )}

        {mode === "new" ? (
          <NewCampaign
            onCancel={() => setMode("table")}
            onCreate={(objective, name) => {
              const start = s.brief.start > s.today ? s.brief.start : s.today;
              const c = createGoogleCampaign(objective, start, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
              setDraft({ ...c, name: name.trim() || c.name });
              openWizard("bidding");
            }}
          />
        ) : mode === "wizard" && draft.google ? (
          <Wizard
            draft={draft}
            onChange={(c) => (setServerIssues(null), setDraft(c))}
            issues={issues}
            scenario={s}
            step={step}
            onStep={setStep}
            saveState={saveState}
            onExit={() => void flush().then(() => setMode("table"))}
            onPublish={publish}
            busy={busy}
            publishes={publishes}
          />
        ) : (
          <main className="gg-main">
            <div className="gg-pagehead">
              <div>
                <h1 className="gg-h1">{MENU.find((m) => m.id === view)?.label}</h1>
                <p className="gg-sub">
                  {s.title} · {s.lead}
                </p>
              </div>
              <span className="gg-row">
                <span className="gg-chip">
                  <Icon name="calendar" size={16} /> {range}
                </span>
                {canEdit && (
                  <button type="button" className="gg-btn gg-btn--primary" onClick={() => openWizard(changed ? "review" : "bidding")}>
                    <Icon name="pencil" size={16} /> {changed ? "Opublikuj zmiany" : "Edytuj kampanię"}
                  </button>
                )}
              </span>
            </div>

            {changed && (
              <div className="gg-note">
                <Icon name="info" size={18} />
                <span>
                  Wersja robocza różni się od opublikowanej kampanii. Tabele pokazują wyniki opublikowanej wersji. Publikacja nr {publishes + 1} = maks. {Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100)}% punktów.
                </span>
              </div>
            )}

            {rounds && results && (
              <div className="gg-note">
                <Icon name="calendar" size={18} />
                <span>
                  Dzień {results.day} z {results.lastDay}. {ended ? "Kampania zakończona: ocena poniżej." : `Zmiany (wykluczenia, słowa kluczowe, budżet, stawka) działają od dnia ${nextDay}.`}
                </span>
                {!ended && opened.pacing === "self" && (
                  <button type="button" className="gg-btn gg-btn--primary gg-btn--small" style={{ marginLeft: "auto" }} onClick={() => void w.next()}>
                    Przewiń do kolejnej rundy
                  </button>
                )}
              </div>
            )}

            {view === "overview" &&
              (results ? (
                <>
                  <ShareCards sim={results.sim} />
                  {rounds && !ended && shown && <RoundsControls c={shown} onBudget={(amount) => void w.decide({ day: nextDay, kind: "budget", target: shown.id, amount })} onTarget={(amount) => void w.decide({ day: nextDay, kind: "bid", target: shown.id, amount })} />}
                  <div className="ads-grid">
                    {grade && <GradeView grade={grade} publishes={publishes} maxPoints={s.maxPoints} title={s.kind === "fix" ? "Ocena: co udało się naprawić" : rounds ? "Ocena rund optymalizacji" : "Ocena kampanii"} />}
                    <div className="ads-stack">
                      <StoreReport sim={results.sim} scenario={s} />
                      <PolicyReport policy={results.policy} names={Object.fromEntries((shown?.adSets ?? []).flatMap((x) => x.ads.map((a) => [a.id, `${x.name}: reklama`])))} />
                      {results.lessons.length > 0 && (
                        <section className="ads-card">
                          <h3>Co warto było zrobić</h3>
                          <ul className="ads-tips">
                            {results.lessons.map((l) => (
                              <li key={l}>{l}</li>
                            ))}
                          </ul>
                        </section>
                      )}
                    </div>
                  </div>
                  <DailyBreakdown sim={results.sim} />
                </>
              ) : (
                <section className="gg-card">
                  <div className="gg-card__body">
                    <p>Tu zobaczysz wyniki kampanii po publikacji: udział w wyświetleniach, koszty, konwersje i ocenę.</p>
                    <p className="gg-help">{s.kind === "fix" ? "Otwórz kampanię, przejdź przez wszystkie kroki kreatora i popraw błędy. Brief klienta jest po prawej." : "Zacznij od „Nowa kampania”. Brief klienta jest po prawej."}</p>
                  </div>
                </section>
              ))}
            {view === "campaigns" && <CampaignsTable c={shown} sim={sim} draftOnly={draftOnly} onEdit={canEdit ? () => openWizard() : undefined} onCreate={!draft.google && !rounds ? () => setMode("new") : undefined} />}
            {view === "adgroups" && shown && <AdGroupsTable c={shown} sim={sim} draftOnly={draftOnly} onEdit={canEdit ? () => openWizard("ads") : undefined} />}
            {view === "ads" && shown && <AdsTable c={shown} sim={sim} draftOnly={draftOnly} business={s.client.name} />}
            {view === "keywords" && shown && <KeywordsTable c={shown} sim={sim} draftOnly={draftOnly} />}
            {view === "terms" && shown && (
              <TermsTable
                c={shown}
                sim={sim}
                onAddKeyword={!ended ? addKeyword : undefined}
                onAddNegative={!ended ? addNegative : undefined}
                note={
                  <span>
                    Zapytania, które ludzie naprawdę wpisali, gdy wyświetliła się reklama. Zaznacz hasło i dodaj je jako wykluczające (gdy przepala budżet) albo jako słowo kluczowe (gdy przynosi konwersje).
                    {!rounds && " Zmiana trafia do wersji roboczej."}
                  </span>
                }
              />
            )}
            {view === "negatives" && shown && <NegativesTable c={rounds ? shown : draft} onRemove={canEdit ? removeNegative : undefined} />}
            {!shown && view !== "campaigns" && view !== "overview" && <p className="gg-sub">Najpierw utwórz kampanię.</p>}
            <p className="gg-help">
              Strefa czasowa konta: (GMT+01:00) Warszawa. Waluta: PLN. Budżet: {shown?.budget?.amount ? `${zl(shown.budget.amount)}/dzień` : "—"}.
            </p>
          </main>
        )}
      </div>
      {brief && <BriefPanel scenario={s} onClose={() => setBrief(false)} />}
    </div>
  );
}

/** Rundy: zmiana budżetu i docelowego CPA od następnego dnia. */
function RoundsControls({ c, onBudget, onTarget }: { c: Campaign; onBudget: (v: number) => void; onTarget: (v: number) => void }) {
  const [budget, setBudget] = useState(c.budget?.amount ?? 0);
  const [target, setTarget] = useState(c.google?.target ?? 0);
  return (
    <section className="gg-card">
      <div className="gg-card__head">Zmiany od jutra</div>
      <div className="gg-card__body" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="ads-stack">
          <span className="gg-q">Budżet dzienny</span>
          <input className="gg-input gg-input--money" type="number" min={5} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
        </label>
        <button type="button" className="gg-btn gg-btn--outline" onClick={() => onBudget(budget)} disabled={budget === c.budget?.amount}>
          Zmień budżet
        </button>
        <label className="ads-stack">
          <span className="gg-q">Docelowy CPA</span>
          <input className="gg-input gg-input--money" type="number" min={1} value={target || ""} onChange={(e) => setTarget(Number(e.target.value))} />
        </label>
        <button type="button" className="gg-btn gg-btn--outline" onClick={() => onTarget(target)} disabled={!target || target === c.google?.target}>
          Ustaw docelowy CPA
        </button>
        <span className="gg-help">Słowa kluczowe i wykluczenia dodajesz w raporcie „Wyszukiwane hasła”. Wykluczenia: {(c.google?.negatives ?? []).map((n) => parseKeyword(n)?.text ?? n).join(", ") || "brak"}.</span>
      </div>
    </section>
  );
}
