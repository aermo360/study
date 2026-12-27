"use client";

import { useMemo, useState } from "react";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import { libraryAspect } from "@/lib/ads/creatives/library";
import { changeObjective, createWithObjective, newId } from "@/lib/ads/draft";
import type { Campaign, Issue } from "@/lib/ads/model";
import { EMPTY_LI, emptyLeadForm } from "@/lib/ads/linkedin-audience";
import { LI_NETWORK, linkedinPlatform } from "@/lib/ads/platforms/linkedin";
import { objectiveOf } from "@/lib/ads/platforms/types";
import type { AdsBackend } from "../backend";
import { useAdsLang, useTx } from "../i18n";
import { selectionOf, type Selection } from "../meta/Editor";
import { ReviewDialog } from "../meta/ReviewDialog";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { useEscape } from "../tiktok/menu";
import { Icon, Unavailable } from "../ui";
import { useWorkspace } from "../useWorkspace";
import { StepGuide } from "../StepGuide";
import { LinkedInTable } from "./CampaignTable";
import { LinkedInEditor } from "./Editor";
import { LinkedInObjectivePage } from "./ObjectivePage";

/** W grupach z formularzem LinkedIn każda reklama potrzebuje formularza: brakujące dostają pusty (jeden na grupę). */
function withLeadForms(c: Campaign): Campaign {
  return {
    ...c,
    adSets: c.adSets.map((s) => {
      if (s.conversionLocation !== "lead_form") return s;
      const form = s.ads.find((a) => a.leadForm)?.leadForm ?? emptyLeadForm(`${c.name} | formularz`);
      return { ...s, ads: s.ads.map((a) => (a.leadForm ? a : { ...a, leadForm: form })) };
    }),
  };
}

/**
 * Nowa kampania LinkedIn: nazwy jak w Menedżerze kampanii (cel + data), budżet do wpisania, „Maksymalne dostarczanie”,
 * pojedynczy obraz. Jak w prawdziwym panelu domyślnie włączone są rozszerzenie grupy odbiorców i Sieć odbiorców LinkedIn.
 */
function createLinkedIn(objective: string, start: string, identity: string): Campaign {
  const p = linkedinPlatform;
  const c = createWithObjective(p, objective, start, identity, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
  const label = objectiveOf(p, objective)?.label ?? "Kampania";
  return withLeadForms({
    ...c,
    name: `${label} ${start}`,
    bidStrategy: "max_delivery",
    adSets: c.adSets.map((s) => ({
      ...s,
      name: `Grupa reklam ${start}`,
      budget: { kind: "daily", amount: 0 },
      pixel: false,
      audience: { ...s.audience, advantagePlus: true },
      placements: { advantage: false, selected: ["li_feed", LI_NETWORK] },
      linkedin: { ...EMPTY_LI },
      ads: s.ads.map((a) => ({ ...a, name: `Reklama ${start}`, format: "single" })),
    })),
  });
}

/** Menedżer kampanii LinkedIn dla jednego scenariusza: pasek, tabela, wybór celu, kreator, publikacja i wyniki. */
export function LinkedInWorkspace({ backend, opened, rev, onBack, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const platform = linkedinPlatform;
  const t = useTx();
  const lang = useAdsLang();
  const offScope = t("Symulator odtwarza tylko zakładkę „Kampanie”: tu tworzysz, edytujesz i publikujesz kampanię, a wyniki widzisz w tabeli pod spodem.");
  const w = useWorkspace({ backend, opened, rev, onChanged });
  const { scenario: s, rounds, draft, setDraft, saveState, flush, busy, published, publishes, grade, results, message, setMessage, serverIssues, setServerIssues } = w;

  const [mode, setMode] = useState<"table" | "editor" | "objective">(!opened.published && opened.draft.objective ? "editor" : "table");
  const [changing, setChanging] = useState(false);
  const [selection, setSelection] = useState<Selection>({ level: "campaign" });
  const [review, setReview] = useState(false);
  const [brief, setBrief] = useState(!opened.published);
  const [focus, setFocus] = useState<{ message: string; level: "error" | "warning"; n: number } | null>(null);

  useEscape(review && !busy, () => setReview(false));

  const issues = useMemo(() => platform.validate(draft, s.today, (id) => libraryAspect(id), lang), [draft, platform, s.today, lang]);

  const doPublish = async () => {
    if (!(await w.publish())) return;
    setReview(false);
    setMode("table");
    setBrief(false);
  };

  const doReset = async () => {
    const d = await w.reset();
    if (!d) return;
    setMode(d.objective ? "editor" : "table");
    setSelection({ level: "campaign" });
  };

  const names = Object.fromEntries((results?.current ?? draft).adSets.flatMap((x) => x.ads.map((a) => [a.id, a.name])));
  const toTable = () => (setFocus(null), void flush().then(() => setMode("table")));

  return (
    <div className={`ads-rd ads-li${brief ? " has-brief" : ""}`}>
      <header className="rd-nav">
        <button type="button" className="rd-nav__back" title={t("Wróć do listy zadań")} aria-label={t("Wróć do listy zadań")} onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={18} />
        </button>
        <span className="li-nav__logo" aria-hidden>
          in
        </span>
        <strong className="rd-nav__brand">{t("Menedżer kampanii")}</strong>
        <nav className="rd-nav__links" aria-label={t("Menu")}>
          <button type="button" className="rd-nav__link is-active" aria-current="page" onClick={() => mode !== "table" && toTable()}>
            {t("Kampanie")}
          </button>
          <Unavailable className="rd-nav__link" why={offScope}>
            {t("Grupy odbiorców")}
          </Unavailable>
          <Unavailable className="rd-nav__link" why={offScope}>
            {t("Analityka")}
          </Unavailable>
          <Unavailable className="rd-nav__link" why={t("Śledzenie konwersji (LinkedIn Insight Tag i API konwersji) jest już skonfigurowane u klienta: w zadaniu wybierasz konwersję w grupie reklam.")}>
            {t("Źródła danych")}
          </Unavailable>
          <Unavailable className="rd-nav__link" why={offScope}>
            {t("Formularze generowania potencjalnych klientów")}
          </Unavailable>
        </nav>
        <span className="ads-toolbar__spacer" />
        {!rounds && (opened.published || published || draft.objective) && (
          <button type="button" className="rd-nav__btn" onClick={doReset}>
            {t("Zacznij od nowa")}
          </button>
        )}
        <button type="button" className={`rd-nav__btn${brief ? " is-pressed" : ""}`} onClick={() => setBrief((b) => !b)}>
          <Icon name="brief" size={14} /> {t("Brief klienta")}
        </button>
        <span className="rd-nav__account">
          <span className="rd-nav__avatar">{s.client.name.slice(0, 1)}</span>
          {t("{client} (konto symulacyjne)", { client: s.client.name })}
        </span>
      </header>

      <StepGuide steps={opened.steps} scenarioId={s.id} draft={draft} published={published} grade={grade} backend={backend} />

      {message && (
        <div className={`ads-banner ads-banner--${message.kind}`} role="status">
          {message.text}
          <button type="button" className="ads-iconbtn" aria-label={t("Zamknij")} onClick={() => setMessage(null)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      <div className={`ads-body${brief ? " has-brief" : ""}`}>
        <div className="ads-body__main">
          {rounds ? (
            <p className="rd-page">{t("Rundy optymalizacji na LinkedIn będą w kolejnym wydaniu symulatora.")}</p>
          ) : mode === "objective" ? (
            <LinkedInObjectivePage
              platform={platform}
              current={changing ? draft.objective : null}
              change={changing}
              onExit={() => setMode(draft.objective ? "editor" : "table")}
              onPick={(id) => {
                if (changing) setDraft(withLeadForms(changeObjective(platform, draft, id)));
                else setDraft(createLinkedIn(id, s.brief.start > s.today ? s.brief.start : s.today, s.client.page));
                setSelection({ level: "campaign" });
                setMode("editor");
              }}
            />
          ) : mode === "editor" ? (
            <LinkedInEditor
              draft={draft}
              onChange={setDraft}
              issues={issues}
              platform={platform}
              scenario={s}
              selection={selection}
              onSelect={setSelection}
              saveState={saveState}
              focus={focus}
              onClose={toTable}
              onReview={() => (setServerIssues(null), setReview(true))}
              onChangeObjective={() => (setChanging(true), setMode("objective"))}
            />
          ) : (
            <div className="rd-page">
              <div className="rd-card rd-intro">
                <strong>{s.title}</strong>
                <span className="ads-muted">{s.lead}</span>
              </div>
              <LinkedInTable
                campaign={draft.objective ? draft : results?.current ?? null}
                sim={results?.sim ?? null}
                platform={platform}
                draftOnly={!published || !results}
                onCreate={!draft.objective ? () => (setChanging(false), setMode("objective")) : undefined}
                onEdit={draft.objective ? (sel) => (setFocus(null), setSelection(sel), setMode("editor")) : undefined}
                onChange={draft.objective ? setDraft : undefined}
              />
              {published && saveState !== "saved" && <p className="ads-muted">{t("Masz niezapisane zmiany w wersji roboczej.")}</p>}
              {published && (
                <p className="ads-muted">
                  {t("Opublikowana wersja ma wyniki z 7 dni. Możesz edytować wersję roboczą i opublikować ponownie (publikacja nr {n} = maks. {pct}% punktów).", { n: publishes + 1, pct: Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100) })}
                </p>
              )}
              {results && (
                <div className="ads-grid">
                  {grade && <GradeView grade={grade} publishes={publishes} maxPoints={s.maxPoints} title={s.kind === "fix" ? t("Ocena: co udało się naprawić") : t("Ocena kampanii")} />}
                  <div className="ads-stack">
                    <StoreReport sim={results.sim} scenario={s} />
                    <PolicyReport policy={results.policy} names={names} />
                  </div>
                </div>
              )}
              {results && <DailyBreakdown sim={results.sim} />}
            </div>
          )}
        </div>
        {brief && <BriefPanel scenario={s} onClose={() => setBrief(false)} />}
      </div>

      {review && (
        <ReviewDialog
          best={backend.bestCounts}
          issues={serverIssues ?? issues}
          busy={busy}
          publishes={publishes}
          onClose={() => setReview(false)}
          onGo={(path: string, clicked?: Issue) => {
            const issue = clicked ?? (serverIssues ?? issues).find((i) => i.path === path);
            setSelection(selectionOf(path));
            setReview(false);
            setMode("editor");
            if (issue) setFocus((f) => ({ message: issue.message, level: issue.level, n: (f?.n ?? 0) + 1 }));
          }}
          onPublish={doPublish}
        />
      )}
    </div>
  );
}
