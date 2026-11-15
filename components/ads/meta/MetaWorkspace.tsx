"use client";

import { useMemo, useState } from "react";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import type { AdsBackend } from "../backend";
import { libraryAspect } from "@/lib/ads/creatives/library";
import { applyAll, changeObjective, createWithObjective, newId } from "@/lib/ads/draft";
import { zl } from "@/lib/ads/format";
import type { Campaign, Decision, Issue } from "@/lib/ads/model";
import { metaPlatform } from "@/lib/ads/platforms/meta";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { Icon, Unavailable } from "../ui";
import { useWorkspace } from "../useWorkspace";
import { CampaignTable } from "./CampaignTable";
import { Editor, selectionOf, type Selection } from "./Editor";
import { ObjectiveDialog } from "./ObjectiveDialog";
import { ReviewDialog } from "./ReviewDialog";

/** Menedżer reklam Meta dla jednego scenariusza: tabela kampanii, edytor, publikacja, wyniki i rundy. */
export function MetaWorkspace({ backend, opened, rev, onBack, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const platform = metaPlatform;
  const w = useWorkspace({ backend, opened, rev, onChanged });
  const { scenario: s, rounds, draft, setDraft, saveState, flush, busy, published, publishes, grade, results, message, setMessage, serverIssues, setServerIssues } = w;

  const [mode, setMode] = useState<"table" | "editor">(!rounds && !opened.published && opened.draft.objective ? "editor" : "table");
  const [selection, setSelection] = useState<Selection>({ level: "campaign" });
  const [objective, setObjective] = useState<null | "create" | "change">(null);
  const [review, setReview] = useState(false);
  const [brief, setBrief] = useState(!opened.published);
  /** Problem wybrany w „Przejrzyj i opublikuj”: edytor przewija do jego pola. */
  const [jump, setJump] = useState<Issue | null>(null);

  const issues = useMemo(() => platform.validate(draft, s.today, (id) => libraryAspect(id)), [draft, platform, s.today]);

  const create = (objectiveId: string) => {
    const c = createWithObjective(platform, objectiveId, s.brief.start > s.today ? s.brief.start : s.today, s.client.page, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
    setDraft(c);
    setObjective(null);
    setSelection({ level: "campaign" });
    setMode("editor");
  };

  const doPublish = async () => {
    if (!(await w.publish())) return;
    setReview(false);
    setMode("table");
    setBrief(false);
  };

  const doDecide = w.decide;
  const doNext = w.next;

  const doReset = async () => {
    const d = await w.reset();
    if (!d) return;
    setMode(d.objective ? "editor" : "table");
    setSelection({ level: "campaign" });
  };

  /** Wiersz tabeli (kampania, zestaw albo reklama) → miejsce w edytorze. */
  const editAt = (id?: string) => {
    let sel: Selection = { level: "campaign" };
    draft.adSets.forEach((x, i) => {
      if (x.id === id) sel = { level: "adSet", s: i };
      const j = x.ads.findIndex((a) => a.id === id);
      if (j >= 0) sel = { level: "ad", s: i, a: j };
    });
    setSelection(sel);
    setMode("editor");
  };

  const tableCampaign = rounds ? results?.current ?? null : published && mode === "table" && results ? results.current : draft.objective ? draft : null;
  const names = Object.fromEntries((results?.current ?? draft).adSets.flatMap((x) => x.ads.map((a) => [a.id, a.name])));
  const pendingDecisions = rounds && results ? results.decisions.filter((d) => d.day > results.day) : [];

  return (
    <div className={`ads-app ads-meta${brief ? " has-brief" : ""}`}>
      <aside className="ads-rail" aria-label="Menu">
        <button type="button" className="ads-rail__btn" title="Wróć do listy zadań" aria-label="Wróć do listy zadań" onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={20} />
        </button>
        <button type="button" className="ads-rail__btn is-active" title="Kampanie" aria-label="Kampanie: tabela kampanii" aria-current="page" onClick={() => mode === "editor" && void flush().then(() => setMode("table"))}>
          <Icon name="chart" size={20} />
        </button>
        <Unavailable side="right" className="ads-rail__btn" label="Grupy odbiorców" why="Biblioteka grup odbiorców (niestandardowe, podobne) jest poza symulatorem. Grupę odbiorców ustawiasz w zestawie reklam.">
          <Icon name="people" size={20} />
        </Unavailable>
        <Unavailable side="right" className="ads-rail__btn" label="Ustawienia konta" why="Ustawienia konta, płatności i uprawnienia są poza symulatorem. Budżety są wirtualne.">
          <Icon name="gear" size={20} />
        </Unavailable>
      </aside>
      <div className="ads-main">
        <header className="ads-top">
          <div className="ads-top__title">
            <strong>Menedżer reklam</strong>
            <Unavailable className="ads-account" why="W zadaniu masz jedno konto reklamowe: konto klienta z briefu. Przełączanie kont jest poza symulatorem.">
              {s.client.name} (konto symulacyjne) <Icon name="chevron" size={12} className="ads-rot90" />
            </Unavailable>
          </div>
          <div className="ads-top__actions">
            {!rounds && (opened.published || published || draft.objective) && (
              <button type="button" className="ads-btn ads-btn--ghost" onClick={doReset}>
                Zacznij od nowa
              </button>
            )}
            <button type="button" className={`ads-btn${brief ? " is-pressed" : ""}`} onClick={() => setBrief((b) => !b)}>
              <Icon name="brief" size={14} /> Brief klienta
            </button>
          </div>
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
            {mode === "editor" && !rounds ? (
              <Editor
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
                jump={jump}
                onJumped={setJump}
                onChangeObjective={() => setObjective("change")}
              />
            ) : (
              <div className="ads-page">
                <h1 className="ads-page__title">
                  {s.title}
                  <small>{s.lead}</small>
                </h1>

                {rounds && results && (
                  <div className="ads-roundbar">
                    <div>
                      <strong>
                        Dzień {results.day} z {results.lastDay}
                      </strong>
                      {!results.final && <span className="ads-muted"> · zmiany w tabeli (włącz/wyłącz, budżet, podmiana kreacji) działają od dnia {results.day + 1}</span>}
                    </div>
                    {results.final ? (
                      <span className="ads-pill ads-pill--done">Kampania zakończona</span>
                    ) : opened.pacing === "self" ? (
                      <button type="button" className="ads-btn ads-btn--primary" onClick={doNext}>
                        Następne dni →
                      </button>
                    ) : (
                      <span className="ads-pill">Kolejne dni przewija prowadzący</span>
                    )}
                  </div>
                )}
                {pendingDecisions.length > 0 && (
                  <div className="ads-banner ads-banner--info">
                    Zmiany od dnia {results!.day + 1}: {pendingDecisions.map((d) => describe(d, names, results!.current)).join(" · ")}
                  </div>
                )}

                <CampaignTable
                  campaign={tableCampaign}
                  sim={results?.sim ?? null}
                  platform={platform}
                  draftOnly={!rounds && (!published || (mode === "table" && !results))}
                  onCreate={!rounds && !draft.objective ? () => setObjective("create") : undefined}
                  onEdit={!rounds && draft.objective ? editAt : undefined}
                  onToggle={!rounds && tableCampaign === draft ? (id, on) => setDraft(applyAll(draft, [{ day: 0, kind: "toggle", target: id, on }], 0)) : undefined}
                  onNote={(text) => setMessage({ kind: "info", text })}
                  rounds={rounds && results ? { day: results.day, lastDay: results.lastDay, final: results.final } : undefined}
                  onDecide={doDecide}
                  available={s.creatives}
                />

                {!rounds && published && saveState !== "saved" && <p className="ads-muted">Masz niezapisane zmiany w szkicu.</p>}
                {!rounds && published && (
                  <p className="ads-muted">
                    Opublikowana wersja ma wyniki z 7 dni. Możesz edytować szkic i opublikować ponownie (publikacja nr {publishes + 1} = maks. {Math.round(Math.max(0.7, 1 - 0.1 * publishes) * 100)}% punktów).
                  </p>
                )}

                {results && (
                  <div className="ads-grid">
                    {grade && !rounds && <GradeView grade={grade} publishes={publishes} maxPoints={s.maxPoints} title={s.kind === "fix" ? "Ocena: co udało się naprawić" : "Ocena kampanii"} />}
                    {rounds && results.grade && <GradeView grade={results.grade} maxPoints={s.maxPoints} title="Ocena rund optymalizacji" />}
                    <div className="ads-stack">
                      <StoreReport sim={results.sim} scenario={s} />
                      {rounds && results.final && results.lessons.length > 0 && (
                        <section className="ads-card">
                          <h3>Co było do zauważenia</h3>
                          <ul>
                            {results.lessons.map((l) => (
                              <li key={l}>{l}</li>
                            ))}
                          </ul>
                          {results.passiveProfit !== null && (
                            <p className="ads-muted">
                              Bez decyzji: {zl(results.passiveProfit)} · decyzje wzorcowe: {zl(results.oracleProfit ?? 0)}
                            </p>
                          )}
                        </section>
                      )}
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
      </div>

      {objective && (
        <ObjectiveDialog
          platform={platform}
          current={draft.objective}
          change={objective === "change"}
          onClose={() => setObjective(null)}
          onPick={(id) => {
            if (objective === "create") create(id);
            else {
              setDraft(changeObjective(platform, draft, id));
              setObjective(null);
            }
          }}
        />
      )}
      {review && (
        <ReviewDialog
          issues={serverIssues ?? issues}
          busy={busy}
          publishes={publishes}
          onClose={() => setReview(false)}
          onGo={(path, issue) => {
            setSelection(selectionOf(path));
            setJump(issue ?? null);
            setReview(false);
            setMode("editor");
          }}
          onPublish={doPublish}
        />
      )}
    </div>
  );
}

function describe(d: Decision, names: Record<string, string>, c: Campaign): string {
  const name = names[d.target] ?? c.adSets.find((s) => s.id === d.target)?.name ?? (c.id === d.target ? c.name : d.target);
  if (d.kind === "toggle") return `${d.on ? "włącz" : "wyłącz"} „${name}”`;
  if (d.kind === "budget") return `budżet „${name}” → ${zl(d.amount)}`;
  return `nowa kreacja w „${name}”`;
}
