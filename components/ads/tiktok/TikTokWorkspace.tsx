"use client";

import { useMemo, useState } from "react";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import type { AdsBackend } from "../backend";
import { libraryAspect } from "@/lib/ads/creatives/library";
import { changeObjective, createWithObjective, newId } from "@/lib/ads/draft";
import type { Campaign } from "@/lib/ads/model";
import { tiktokPlatform } from "@/lib/ads/platforms/tiktok";
import { objectiveOf } from "@/lib/ads/platforms/types";
import { selectionOf, type Selection } from "../meta/Editor";
import { ReviewDialog } from "../meta/ReviewDialog";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { Icon } from "../ui";
import { useWorkspace } from "../useWorkspace";
import { TikTokTable } from "./CampaignTable";
import { TikTokEditor } from "./Editor";
import { ObjectivePage } from "./ObjectivePage";

/** Nowa kampania TikTok: nazwy jak w kreatorze (cel + data), budżet do wpisania, reklama wideo. */
function createTikTok(objective: string, start: string, identity: string): Campaign {
  const p = tiktokPlatform;
  const c = createWithObjective(p, objective, start, identity, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
  const label = objectiveOf(p, objective)?.label ?? "Kampania";
  const stamp = start.replaceAll("-", "");
  return {
    ...c,
    name: `${label}${stamp}`,
    adSets: c.adSets.map((s) => ({
      ...s,
      name: `Grupa reklam ${stamp}`,
      budget: { kind: "daily", amount: 0 },
      ads: s.ads.map((a) => ({ ...a, name: `Reklama ${stamp}`, format: "video" })),
    })),
  };
}

/** TikTok Ads Manager dla jednego scenariusza: czarny pasek, tabela, kreator celu, edytor, publikacja i wyniki. */
export function TikTokWorkspace({ backend, opened, rev, onBack, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const platform = tiktokPlatform;
  const w = useWorkspace({ backend, opened, rev, onChanged });
  const { scenario: s, rounds, draft, setDraft, saveState, flush, busy, published, publishes, grade, results, message, setMessage, serverIssues, setServerIssues } = w;

  const [mode, setMode] = useState<"table" | "editor" | "objective">(!opened.published && opened.draft.objective ? "editor" : "table");
  const [changing, setChanging] = useState(false);
  const [selection, setSelection] = useState<Selection>({ level: "campaign" });
  const [review, setReview] = useState(false);
  const [brief, setBrief] = useState(!opened.published);

  const issues = useMemo(() => platform.validate(draft, s.today, (id) => libraryAspect(id)), [draft, platform, s.today]);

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

  const tableCampaign = published && mode === "table" && results ? results.current : draft.objective ? draft : null;
  const names = Object.fromEntries((results?.current ?? draft).adSets.flatMap((x) => x.ads.map((a) => [a.id, a.name])));

  return (
    <div className="ads-tt">
      <header className="tt-nav">
        <button type="button" className="tt-nav__back" title="Wróć do listy zadań" aria-label="Wróć do listy zadań" onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={18} />
        </button>
        <strong className="tt-nav__brand">Menedżer reklam</strong>
        <nav className="tt-nav__links" aria-label="Menu">
          <span>Pulpit</span>
          <span className="is-active">Kampania</span>
          <span>Zasoby</span>
          <span>Raporty</span>
        </nav>
        <span className="ads-toolbar__spacer" />
        {!rounds && (opened.published || published || draft.objective) && (
          <button type="button" className="tt-nav__btn" onClick={doReset}>
            Zacznij od nowa
          </button>
        )}
        <button type="button" className={`tt-nav__btn${brief ? " is-pressed" : ""}`} onClick={() => setBrief((b) => !b)}>
          <Icon name="brief" size={14} /> Brief klienta
        </button>
        <span className="tt-nav__account">
          <span className="tt-nav__avatar">{s.client.name.slice(0, 1)}</span>
          {s.client.name} (konto symulacyjne)
        </span>
      </header>

      {message && (
        <div className={`ads-banner ads-banner--${message.kind}`} role="status">
          {message.text}
          <button type="button" className="ads-iconbtn" aria-label="Zamknij" onClick={() => setMessage(null)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      <div className={`ads-body${brief ? " has-brief" : ""}`}>
        <div className="ads-body__main">
          {rounds ? (
            <p className="tt-page">Rundy optymalizacji na TikToku będą w kolejnym wydaniu symulatora.</p>
          ) : mode === "objective" ? (
            <ObjectivePage
              platform={platform}
              current={changing ? draft.objective : null}
              change={changing}
              onExit={() => setMode(draft.objective ? "editor" : "table")}
              onPick={(id) => {
                if (changing) setDraft(changeObjective(platform, draft, id));
                else setDraft(createTikTok(id, s.brief.start > s.today ? s.brief.start : s.today, s.client.page));
                setSelection({ level: "campaign" });
                setMode("editor");
              }}
            />
          ) : mode === "editor" ? (
            <TikTokEditor
              draft={draft}
              onChange={setDraft}
              issues={issues}
              platform={platform}
              scenario={s}
              selection={selection}
              onSelect={setSelection}
              saveState={saveState}
              onClose={() => void flush().then(() => setMode("table"))}
              onReview={() => (setServerIssues(null), setReview(true))}
              onChangeObjective={() => (setChanging(true), setMode("objective"))}
            />
          ) : (
            <div className="tt-page">
              <div className="tt-suggest">
                <strong>{s.title}</strong>
                <span className="ads-muted">{s.lead}</span>
              </div>
              <TikTokTable
                campaign={tableCampaign}
                sim={results?.sim ?? null}
                platform={platform}
                draftOnly={!published || (mode === "table" && !results)}
                onCreate={!draft.objective ? () => (setChanging(false), setMode("objective")) : undefined}
                onEdit={draft.objective ? () => setMode("editor") : undefined}
              />
              {published && saveState !== "saved" && <p className="ads-muted">Masz niezapisane zmiany w wersji roboczej.</p>}
              {published && (
                <p className="ads-muted">
                  Opublikowana wersja ma wyniki z 7 dni. Możesz edytować wersję roboczą i opublikować ponownie (publikacja nr {publishes + 1} = maks. {Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100)}% punktów).
                </p>
              )}
              {results && (
                <div className="ads-grid">
                  {grade && <GradeView grade={grade} publishes={publishes} maxPoints={s.maxPoints} title={s.kind === "fix" ? "Ocena: co udało się naprawić" : "Ocena kampanii"} />}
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
          issues={serverIssues ?? issues}
          busy={busy}
          publishes={publishes}
          onClose={() => setReview(false)}
          onGo={(path) => {
            setSelection(selectionOf(path));
            setReview(false);
            setMode("editor");
          }}
          onPublish={doPublish}
        />
      )}
    </div>
  );
}
