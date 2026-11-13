"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { decide, nextRound, openScenario, publishCampaign, resetScenario, saveDraft, type OpenedScenario, type ResultsView } from "@/app/gra/ads-actions";
import { libraryAspect } from "@/lib/ads/creatives/library";
import { changeObjective, createWithObjective, newId } from "@/lib/ads/draft";
import { zl } from "@/lib/ads/format";
import type { Campaign, Decision, Grade, Issue } from "@/lib/ads/model";
import { metaPlatform } from "@/lib/ads/platforms/meta";
import { BriefPanel, DailyBreakdown, GradeView, PolicyReport, StoreReport } from "../Report";
import { Icon } from "../ui";
import { CampaignTable } from "./CampaignTable";
import { Editor, selectionOf, type SaveState, type Selection } from "./Editor";
import { ObjectiveDialog } from "./ObjectiveDialog";
import { ReviewDialog } from "./ReviewDialog";

const AUTOSAVE_MS = 1500;

/** Menedżer reklam Meta dla jednego scenariusza: tabela kampanii, edytor, publikacja, wyniki i rundy. */
export function MetaWorkspace({ code, opened, rev, onBack, onChanged }: { code: string; opened: OpenedScenario; rev: number; onBack: () => void; onChanged: () => void }) {
  const platform = metaPlatform;
  const s = opened.scenario;
  const rounds = s.kind === "rounds";

  const [draft, setDraftState] = useState<Campaign>(opened.draft);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [mode, setMode] = useState<"table" | "editor">(!rounds && !opened.published && opened.draft.objective ? "editor" : "table");
  const [selection, setSelection] = useState<Selection>({ level: "campaign" });
  const [objective, setObjective] = useState<null | "create" | "change">(null);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState(opened.published);
  const [publishes, setPublishes] = useState(opened.publishes);
  const [grade, setGrade] = useState<Grade | null>(opened.grade);
  const [results, setResults] = useState<ResultsView | null>(opened.results);
  const [brief, setBrief] = useState(!opened.published);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [serverIssues, setServerIssues] = useState<Issue[] | null>(null);

  // ── Autozapis: jedno żądanie naraz, po 1,5 s od ostatniej zmiany ─────────────
  const draftRef = useRef(draft);
  const savedRef = useRef(draft);
  const revRef = useRef(opened.revision);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    flushRef.current = async function flush(): Promise<void> {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (inflight.current) {
        await inflight.current;
        if (draftRef.current !== savedRef.current) return flush();
        return;
      }
      const snapshot = draftRef.current;
      if (snapshot === savedRef.current) return;
      setSaveState("saving");
      let ok = true;
      const run = (async () => {
        const r = await saveDraft(code, s.id, revRef.current, snapshot);
        if (r.ok) {
          revRef.current = r.revision;
          savedRef.current = snapshot;
          setSaveState(draftRef.current === snapshot ? "saved" : "dirty");
        } else if ("conflict" in r) {
          revRef.current = r.revision;
          savedRef.current = r.draft;
          draftRef.current = r.draft;
          setDraftState(r.draft);
          setSaveState("saved");
          setMessage({ kind: "info", text: r.error });
        } else {
          ok = false;
          setSaveState("error");
          setMessage({ kind: "error", text: r.error });
        }
      })();
      inflight.current = run;
      await run;
      inflight.current = null;
      if (ok && draftRef.current !== savedRef.current) timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    };
  });
  const flush = useCallback(() => flushRef.current(), []);

  const setDraft = useCallback(
    (c: Campaign) => {
      draftRef.current = c;
      setDraftState(c);
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    },
    [flush],
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  // Prowadzący przewinął czas albo zmienił ustawienia: w rundach dociągamy wyniki.
  const lastRev = useRef(rev);
  useEffect(() => {
    if (!rounds || lastRev.current === rev) return;
    lastRev.current = rev;
    void openScenario(code, s.id).then((r) => {
      if (r.ok) setResults(r.opened.results);
    });
  }, [rev, rounds, code, s.id]);

  const issues = useMemo(() => platform.validate(draft, s.today, (id) => libraryAspect(id)), [draft, platform, s.today]);

  const create = (objectiveId: string) => {
    const c = createWithObjective(platform, objectiveId, s.brief.start > s.today ? s.brief.start : s.today, s.client.page, { campaign: newId("c"), adSet: newId("s"), ad: newId("a") });
    setDraft(c);
    setObjective(null);
    setSelection({ level: "campaign" });
    setMode("editor");
  };

  const doPublish = async () => {
    setBusy(true);
    setMessage(null);
    if (timer.current) clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    const r = await publishCampaign(code, s.id, draftRef.current);
    setBusy(false);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    if ("issues" in r.outcome) {
      setServerIssues(r.outcome.issues);
      return;
    }
    revRef.current = r.outcome.revision;
    savedRef.current = draftRef.current;
    setSaveState("saved");
    setPublished(true);
    setPublishes(r.outcome.publishes);
    setGrade(r.outcome.grade);
    setResults(r.outcome.results);
    setReview(false);
    setMode("table");
    setBrief(false);
    onChanged();
    window.scrollTo({ top: 0 });
  };

  const doDecide = async (d: Decision) => {
    setMessage(null);
    const r = await decide(code, s.id, d);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    setResults(r.results);
    setMessage({ kind: "info", text: `Zmiana zapisana: działa od dnia ${d.day}.` });
  };

  const doNext = async () => {
    const r = await nextRound(code, s.id);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    setResults(r.results);
    onChanged();
  };

  const doReset = async () => {
    if (!window.confirm("Zacząć od nowa? Szkic wróci do stanu początkowego (opublikowana wersja i punkty zostają).")) return;
    const r = await resetScenario(code, s.id);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    revRef.current = r.revision;
    savedRef.current = r.draft;
    draftRef.current = r.draft;
    setDraftState(r.draft);
    setSaveState("saved");
    setMode(r.draft.objective ? "editor" : "table");
    setSelection({ level: "campaign" });
  };

  const tableCampaign = rounds ? results?.current ?? null : published && mode === "table" && results ? results.current : draft.objective ? draft : null;
  const names = Object.fromEntries((results?.current ?? draft).adSets.flatMap((x) => x.ads.map((a) => [a.id, a.name])));
  const pendingDecisions = rounds && results ? results.decisions.filter((d) => d.day > results.day) : [];

  return (
    <div className="ads-app">
      <aside className="ads-rail" aria-label="Menu">
        <button type="button" className="ads-rail__btn" title="Wróć do listy zadań" aria-label="Wróć do listy zadań" onClick={() => void flush().then(onBack)}>
          <Icon name="back" size={20} />
        </button>
        <span className="ads-rail__btn is-active" title="Kampanie">
          <Icon name="chart" size={20} />
        </span>
        <span className="ads-rail__btn" title="Grupy odbiorców (niedostępne w symulatorze)">
          <Icon name="people" size={20} />
        </span>
        <span className="ads-rail__btn" title="Ustawienia (niedostępne w symulatorze)">
          <Icon name="gear" size={20} />
        </span>
      </aside>
      <div className="ads-main">
        <header className="ads-top">
          <div className="ads-top__title">
            <strong>Menedżer reklam</strong>
            <span className="ads-account">
              {s.client.name} (konto symulacyjne) <Icon name="chevron" size={12} />
            </span>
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
                  onEdit={!rounds && draft.objective ? () => setMode("editor") : undefined}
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

function describe(d: Decision, names: Record<string, string>, c: Campaign): string {
  const name = names[d.target] ?? c.adSets.find((s) => s.id === d.target)?.name ?? (c.id === d.target ? c.name : d.target);
  if (d.kind === "toggle") return `${d.on ? "włącz" : "wyłącz"} „${name}”`;
  if (d.kind === "budget") return `budżet „${name}” → ${zl(d.amount)}`;
  return `nowa kreacja w „${name}”`;
}
