"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ReportModal } from "@/components/gtm/GtmWorkspace";
import { NextStepCard, StepsPanel } from "@/components/gtm/steps";
import { Field, Modal } from "@/components/gtm/ui";
import { useSimWorkspace } from "@/components/sim/useSimWorkspace";
import type { AutoBackend, OpenedAuto } from "@/lib/auto/api-types";
import { runScenario, validateScenario, type Issue } from "@/lib/auto/engine";
import type { StepProgress } from "@/lib/auto/grade";
import { explainError } from "@/lib/auto/explain";
import { APPS, MODULE_DEFS, SCHEDULE_LABELS, newModule } from "@/lib/auto/modules";
import type { AutoDoc, Filter, Link, Module, ModuleType, Run, Scenario } from "@/lib/auto/model";
import { stable } from "@/lib/gtm/stable";
import { Canvas } from "./Canvas";
import { AddModule, FilterEditor, ModuleEditor, ScheduleEditor } from "./editors";
import { Coach, type CoachTarget } from "./Coach";
import { Inspector, RunPanel } from "./RunPanel";

type Adding = { after: number; insert: boolean } | null;

const GRADE_NOTE = "Ocena uruchamia scenariusz na wszystkich danych zadania (także na zgłoszeniach ukrytych) i sprawdza efekty: arkusze, Slacka, skrzynkę i koszt AI.";

const ago = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
};

/** Ostatni moduł ścieżki (tam zwykle dodaje się następny krok): liść o najwyższym numerze, inaczej wyzwalacz. */
function lastLeaf(sc: Scenario): number {
  const from = new Set(sc.links.map((l) => l.from));
  const leaves = sc.modules.filter((m) => !from.has(m.id) || m.type === "flow.router").map((m) => m.id);
  return leaves.length ? Math.max(...leaves) : (sc.modules[0]?.id ?? 1);
}

/** Miejsce kroku zadania na ekranie (patrz AutoStep.where) jako cel palca. */
export function resolveWhere(sc: Scenario, where: string | undefined, title: string, text: string): CoachTarget {
  const add = (msg: string): CoachTarget => ({ key: `add-${lastLeaf(sc)}`, title, text: msg });
  if (!where) return add(text);
  if (where.startsWith("module:")) {
    const type = where.slice(7);
    const m = sc.modules.find((x) => x.type === type);
    const def = MODULE_DEFS[type as Module["type"]];
    if (m) return { key: `module-${m.id}`, title, text: `Kliknij ten moduł, żeby otworzyć ustawienia. ${text}` };
    return add(`Tego modułu jeszcze nie ma: kliknij „+” i wybierz „${def ? `${APPS[def.app].label} · ${def.label}` : type}”. ${text}`);
  }
  if (where === "link:router") {
    const r = sc.modules.find((x) => x.type === "flow.router");
    const l = r && sc.links.find((x) => x.from === r.id);
    if (l) return { key: `filter-${l.from}-${l.to}`, title, text: `Kliknij lejek na połączeniu za routerem, żeby ustawić filtr trasy. ${text}` };
    if (r) return { key: `add-${r.id}`, title, text: `Dodaj trasę: kliknij „+” przy routerze. ${text}` };
    return add(`Najpierw dodaj Router: kliknij „+” i wybierz „Sterowanie przepływem · Router”. ${text}`);
  }
  return { key: where, title, text };
}

const TOUR_KEY = "study-auto-tour";

function tourStops(sc: Scenario): CoachTarget[] {
  const first = sc.modules[0]?.id ?? 1;
  return [
    { key: "steps", title: "Kroki i podpowiedzi", text: "Tu jest zadanie krok po kroku. Przy każdym kroku „👉 Pokaż gdzie” wskaże palcem, gdzie kliknąć, a „Sprawdź postęp” powie, co już działa." },
    { key: `add-${lastLeaf(sc)}`, title: "Dodaj moduł", text: "„+” dodaje kolejny krok scenariusza, np. Gemini, router albo arkusz. Moduły łączą się same, od lewej do prawej." },
    { key: `module-${first}`, title: "Ustawienia modułu", text: "Kliknięcie w kółko otwiera ustawienia. W polach przycisk „+ Wstaw” dodaje dane z wcześniejszych modułów, np. treść zgłoszenia." },
    { key: "run", title: "Uruchom raz", text: "Test na danych testowych, bez oceny. Klikaj po każdej zmianie, ile razy chcesz: nad modułami pojawią się bańki z liczbą operacji, a na dole wynik i wyjaśnienia błędów." },
    { key: "switch", title: "Włącz scenariusz", text: "Gdy wszystko działa: przełącznik WŁ. zapisuje wersję i wysyła ją do oceny. Każde kolejne włączenie obniża punkty o 10%, więc najpierw testuj." },
  ];
}

function scheduleText(s: Scenario): string {
  const sc = s.schedule;
  if (sc.every === "instant") return SCHEDULE_LABELS.instant;
  if (sc.every === "once") return SCHEDULE_LABELS.once;
  if (sc.every === "week") return `Co tydzień: ${sc.day}, ${sc.time}`;
  return `${SCHEDULE_LABELS[sc.every]}, ${sc.time}`;
}

export function AutoWorkspace({ backend, opened, onBack, extra, onChanged }: { backend: AutoBackend; opened: OpenedAuto; onBack?: () => void; extra?: ReactNode; onChanged?: () => void }) {
  const ws = useSimWorkspace<AutoDoc, Issue>({ backend, opened, onChanged, prefix: "study-auto-draft" });
  const s = opened.scenario;
  const sc = ws.doc.scenario;
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [filterLink, setFilterLink] = useState<Link | null>(null);
  const [adding, setAdding] = useState<Adding>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [inspect, setInspect] = useState<number | null>(null);
  const [recordId, setRecordId] = useState<string>("all");
  const [dataOpen, setDataOpen] = useState(false);
  const [submit, setSubmit] = useState(false);
  const [brief, setBrief] = useState(opened.versions.length === 0 && opened.publishes === 0);
  const [report, setReport] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [progress, setProgress] = useState<StepProgress[] | null>(null);
  const [progressBusy, setProgressBusy] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [nextHidden, setNextHidden] = useState(false);
  const [runN, setRunN] = useState(0);
  const [runAt, setRunAt] = useState("");
  const [runSame, setRunSame] = useState(false);
  const lastSig = useRef("");
  const [coach, setCoach] = useState<CoachTarget | null>(null);
  const [tour, setTour] = useState<CoachTarget[] | null>(null);
  const [tourI, setTourI] = useState(0);
  const closeCoach = useCallback(() => {
    setCoach(null);
    setTour(null);
  }, []);
  const show = useCallback((t: CoachTarget) => {
    setTour(null);
    setCoach(t);
  }, []);
  const docRef = useRef(ws.doc);
  useEffect(() => {
    docRef.current = ws.doc;
  }, [ws.doc]);

  const setScenario = useCallback((f: (s: Scenario) => Scenario) => ws.setDoc((d) => ({ ...d, scenario: f(d.scenario) })), [ws]);
  const records = s.records;
  const trigger = sc.modules.find((m) => MODULE_DEFS[m.type]?.trigger);
  const formTrigger = trigger?.type === "forms.watch";
  const changed = useMemo(() => (ws.live ? stable(ws.live) !== stable(ws.doc) : true), [ws.live, ws.doc]);
  const active = ws.versions.length > 0;

  const doRun = () => {
    const recs = recordId === "all" ? records : records.filter((r) => r.id === recordId);
    try {
      const r = runScenario(docRef.current.scenario, { records: recs });
      // Podpis wyniku: ten sam scenariusz na tych samych danych daje ten sam wynik (model jest deterministyczny).
      const sig = JSON.stringify([recordId, r.operations, r.sheets, r.slack, r.mail, r.crm, r.errors, r.links]);
      setRunSame(sig === lastSig.current);
      lastSig.current = sig;
      setRun(r);
      setRunN((n) => n + 1);
      setRunAt(new Date().toLocaleTimeString("pl-PL"));
      setInspect(null);
    } catch {
      setRun(null);
      ws.setMessage({ kind: "error", text: "Nie udało się uruchomić scenariusza." });
    }
  };

  // Przewodnik przy pierwszym otwarciu symulatora w tej przeglądarce (po briefie).
  useEffect(() => {
    if (brief) return;
    let seen = true;
    try {
      seen = localStorage.getItem(TOUR_KEY) === "1";
      localStorage.setItem(TOUR_KEY, "1");
    } catch {
      /* prywatne okno: bez przewodnika */
    }
    if (seen) return;
    const t = setTimeout(() => {
      setTour(tourStops(docRef.current.scenario));
      setTourI(0);
    }, 400);
    return () => clearTimeout(t);
  }, [brief]);

  const checkProgress = async () => {
    setProgressBusy(true);
    setProgressError(null);
    try {
      await ws.flush();
      const r = await backend.progress(s.id, docRef.current);
      if (r.ok) setProgress(r.steps);
      else setProgressError(r.error);
    } catch {
      setProgressError("Brak połączenia z serwerem: spróbuj za chwilę.");
    } finally {
      setProgressBusy(false);
    }
  };

  /* -------------------------------------------------------------- zmiany scenariusza */

  const nextId = () => Math.max(0, ...sc.modules.map((m) => m.id)) + 1;

  const addModule = (type: ModuleType) => {
    if (!adding) return;
    const id = nextId();
    const m = newModule(type, id);
    setScenario((x) => {
      const parent = x.modules.find((mm) => mm.id === adding.after);
      const outgoing = x.links.filter((l) => l.from === adding.after);
      // Wstawienie w środek: nowy moduł przejmuje połączenia rodzica (nie dla routera, który ma wiele tras).
      if (adding.insert && parent?.type !== "flow.router" && outgoing.length) {
        return {
          ...x,
          modules: [...x.modules, m],
          links: [...x.links.filter((l) => l.from !== adding.after), { from: adding.after, to: id }, ...outgoing.map((l) => ({ ...l, from: id }))],
        };
      }
      return { ...x, modules: [...x.modules, m], links: [...x.links, { from: adding.after, to: id }] };
    });
    setAdding(null);
    setEditing(id);
    setSelected(id);
  };

  const saveModule = (m: Module) => {
    setScenario((x) => ({ ...x, modules: x.modules.map((mm) => (mm.id === m.id ? m : mm)) }));
    setEditing(null);
  };

  const deleteModule = (id: number) => {
    setScenario((x) => {
      const incoming = x.links.find((l) => l.to === id);
      const outgoing = x.links.filter((l) => l.from === id);
      // Moduł z jednym wyjściem: dzieci podpinamy pod rodzica; router: usuwamy całą gałąź za nim.
      const m = x.modules.find((mm) => mm.id === id);
      if (m?.type !== "flow.router" && outgoing.length <= 1 && incoming) {
        return {
          ...x,
          modules: x.modules.filter((mm) => mm.id !== id),
          links: [...x.links.filter((l) => l.to !== id && l.from !== id), ...outgoing.map((l) => ({ ...l, from: incoming.from, filter: l.filter ?? incoming.filter }))],
        };
      }
      const drop = new Set<number>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const l of x.links)
          if (drop.has(l.from) && !drop.has(l.to)) {
            drop.add(l.to);
            grew = true;
          }
      }
      return { ...x, modules: x.modules.filter((mm) => !drop.has(mm.id)), links: x.links.filter((l) => !drop.has(l.from) && !drop.has(l.to)) };
    });
    setEditing(null);
    setSelected(null);
  };

  const saveFilter = (l: Link, f: Filter | undefined) => {
    setScenario((x) => ({ ...x, links: x.links.map((ll) => (ll.from === l.from && ll.to === l.to ? (f && f.groups.length ? { ...ll, filter: f } : { from: ll.from, to: ll.to }) : ll)) }));
    setFilterLink(null);
  };

  const editingModule = editing !== null ? sc.modules.find((m) => m.id === editing) : undefined;
  const saveLabel = ws.saveState === "saved" ? "Zapisano" : ws.saveState === "saving" ? "Zapisywanie…" : ws.saveState === "dirty" ? "Niezapisane zmiany" : "Błąd zapisu";
  const current = recordId === "all" ? null : records.find((r) => r.id === recordId);

  return (
    <div className="gtm-root auto-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">{s.title}</span>
        <span className={`gtm-learn__save${ws.saveState === "error" ? " gtm-learn__save--error" : ""}`}>{saveLabel}</span>
        <button type="button" data-coach="brief" onClick={() => setBrief(true)}>
          Brief
        </button>
        {s.steps.length > 0 && (
          <button type="button" data-coach="steps" onClick={() => setStepsOpen(true)}>
            Kroki i podpowiedzi
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setTour(tourStops(sc));
            setTourI(0);
          }}
        >
          Jak to działa?
        </button>
        {ws.grade && (
          <button type="button" onClick={() => setReport(true)}>
            Ocena: {ws.grade.pct}%
          </button>
        )}
        {extra}
        {onBack && (
          <button type="button" onClick={onBack}>
            ← Lista zadań
          </button>
        )}
      </div>

      <header className="auto-head">
        <span className="auto-head__logo" aria-hidden>
          ◎
        </span>
        <input className="auto-head__name" value={sc.name} onChange={(e) => setScenario((x) => ({ ...x, name: e.target.value }))} aria-label="Nazwa scenariusza" />
        <span className="gtm-small gtm-muted">{s.client.name}</span>
      </header>

      {ws.message && (
        <div className={`gtm-msg${ws.message.kind === "error" ? " gtm-msg--error" : ""}`}>
          {ws.message.text}
          {ws.message.restore && (
            <button type="button" className="gtm-btn gtm-btn--small" onClick={ws.message.restore}>
              Przywróć moją wersję
            </button>
          )}
          <button type="button" onClick={() => ws.setMessage(null)}>
            OK
          </button>
        </div>
      )}

      <div className="auto-stage">
        <Canvas
          scenario={sc}
          selected={selected}
          run={run}
          onOpen={(id) => {
            setSelected(id);
            setEditing(id);
          }}
          onAddAfter={(id) => setAdding({ after: id, insert: false })}
          onLink={setFilterLink}
          onBubble={setInspect}
          runKey={runN}
        />
        {s.steps.length > 0 &&
          (nextHidden ? (
            <button type="button" className="gtm-btn gtm-btn--small auto-next-show" onClick={() => setNextHidden(false)}>
              Następny krok
            </button>
          ) : (
            <div className="auto-next">
              <button type="button" className="gtm-icon-btn auto-next__hide" aria-label="Zwiń kartę następnego kroku" onClick={() => setNextHidden(true)}>
                ⌄
              </button>
              <NextStepCard steps={s.steps} progress={progress} onOpen={() => setStepsOpen(true)} />
            </div>
          ))}
      </div>

      {run && (
        <RunPanel
          run={run}
          records={records}
          scenario={sc}
          runN={runN}
          at={runAt}
          same={runSame}
          onShow={show}
          onOpenModule={(id) => {
            setSelected(id);
            setEditing(id);
          }}
          onClose={() => setRun(null)}
        />
      )}

      <footer className="auto-toolbar">
        <button type="button" data-coach="run" className="auto-run-btn" onClick={doRun} title="Uruchom scenariusz na danych testowych (bez oceny)">
          {runN ? "▶ Uruchom ponownie" : "▶ Uruchom raz"}
        </button>
        {formTrigger && (
          <select className="gtm-select auto-toolbar__select" value={recordId} onChange={(e) => setRecordId(e.target.value)} aria-label="Dane testowe do uruchomienia">
            <option value="all">Wszystkie zgłoszenia testowe ({records.length})</option>
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.fields.imie || "(bez imienia)"}: {r.fields.temat}
              </option>
            ))}
          </select>
        )}
        {formTrigger && (
          <button type="button" data-coach="data" className="gtm-btn gtm-btn--small" onClick={() => setDataOpen(true)}>
            Dane testowe
          </button>
        )}
        <span className="auto-toolbar__sep" />
        <button type="button" data-coach="switch" className={`auto-switch${active ? " auto-switch--on" : ""}`} onClick={() => setSubmit(true)} title="Włącz scenariusz: zapisuje wersję i wysyła ją do oceny">
          <span className="auto-switch__knob" />
          {active ? "WŁ." : "WYŁ."}
        </button>
        <span className="gtm-small">{active ? (changed ? "Zmiany nieopublikowane" : "Scenariusz włączony") : "Scenariusz wyłączony"}</span>
        <button type="button" data-coach="schedule" className="gtm-btn gtm-btn--small" onClick={() => setScheduleOpen(true)}>
          ⏱ {scheduleText(sc)}
        </button>
        <span style={{ flex: 1 }} />
        {current && <span className="gtm-small gtm-muted">Uruchomienie na: {current.fields.imie}</span>}
        <button type="button" className="gtm-btn gtm-btn--small" onClick={() => setVersionsOpen(true)}>
          Historia wersji ({ws.versions.length})
        </button>
        {active && changed && (
          <button type="button" className="gtm-btn gtm-btn--primary gtm-btn--small" onClick={() => setSubmit(true)}>
            Opublikuj zmiany
          </button>
        )}
      </footer>

      {editingModule && (
        <ModuleEditor
          key={editingModule.id}
          module={editingModule}
          scenario={sc}
          onSave={saveModule}
          onDelete={() => deleteModule(editingModule.id)}
          onInsertAfter={() => {
            setEditing(null);
            setAdding({ after: editingModule.id, insert: true });
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {filterLink && <FilterEditor link={filterLink} scenario={sc} onSave={(f) => saveFilter(filterLink, f)} onClose={() => setFilterLink(null)} />}
      {adding && <AddModule onPick={addModule} onClose={() => setAdding(null)} />}
      {scheduleOpen && (
        <ScheduleEditor
          schedule={sc.schedule}
          instant={formTrigger}
          onSave={(x) => {
            setScenario((y) => ({ ...y, schedule: x }));
            setScheduleOpen(false);
          }}
          onClose={() => setScheduleOpen(false)}
        />
      )}
      {inspect !== null && run && <Inspector id={inspect} run={run} scenario={sc} records={records} onClose={() => setInspect(null)} />}
      {dataOpen && <TestData opened={opened} onPick={(id) => setRecordId(id)} onClose={() => setDataOpen(false)} />}
      {submit && (
        <PublishDialog
          scenario={sc}
          busy={ws.busy}
          serverIssues={ws.issues}
          onOpenModule={(id) => {
            setSubmit(false);
            setEditing(id);
          }}
          onShowModule={(id, title, text) => {
            setSubmit(false);
            ws.setIssues(null);
            show({ key: `module-${id}`, title, text: `Kliknij ten moduł. ${text}` });
          }}
          onClose={() => {
            setSubmit(false);
            ws.setIssues(null);
          }}
          onPublish={async (meta) => {
            if (await ws.publish(meta)) {
              setSubmit(false);
              setReport(true);
            }
          }}
          nextN={(ws.versions.at(-1)?.n ?? 0) + 1}
        />
      )}
      {brief && <BriefModal opened={opened} onClose={() => setBrief(false)} />}
      {report && ws.grade && <ReportModal grade={ws.grade} maxPoints={s.maxPoints} publishes={ws.publishes} steps={s.steps} note={GRADE_NOTE} onClose={() => setReport(false)} />}
      {versionsOpen && (
        <Modal title="Historia wersji" onClose={() => setVersionsOpen(false)}>
          {ws.versions.length === 0 ? (
            <p className="gtm-muted">Scenariusz nie był jeszcze włączany. Włączenie zapisuje wersję i wysyła ją do oceny.</p>
          ) : (
            <ul className="auto-msgs">
              {[...ws.versions].reverse().map((v) => (
                <li key={v.n}>
                  <strong>
                    Wersja {v.n}: {v.name}
                  </strong>{" "}
                  <span className="gtm-small gtm-muted">{ago(v.at)}</span>
                  {v.description && <p>{v.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
      {stepsOpen && (
        <StepsPanel
          steps={s.steps}
          progress={progress}
          busy={progressBusy}
          error={progressError}
          onCheck={() => void checkProgress()}
          onClose={() => setStepsOpen(false)}
          onShow={(i) => {
            const st = s.steps[i];
            setStepsOpen(false);
            show(resolveWhere(sc, st.where, `Krok ${i + 1}: ${st.title}`, st.detail[0] ?? st.hint));
          }}
        />
      )}
      {(coach || tour) && (
        <Coach
          target={tour ? (tour[tourI] ?? null) : coach}
          onClose={closeCoach}
          tour={
            tour
              ? {
                  i: tourI,
                  n: tour.length,
                  onNext: () => setTourI((k) => k + 1),
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ okna */

function PublishDialog({
  scenario,
  busy,
  serverIssues,
  onOpenModule,
  onShowModule,
  onClose,
  onPublish,
  nextN,
}: {
  scenario: Scenario;
  busy: boolean;
  serverIssues: Issue[] | null;
  onOpenModule: (id: number) => void;
  onShowModule: (id: number, title: string, text: string) => void;
  onClose: () => void;
  onPublish: (meta: { name: string; description: string }) => void;
  nextN: number;
}) {
  const [name, setName] = useState(`Wersja ${nextN}`);
  const [description, setDescription] = useState("");
  const issues = serverIssues ?? validateScenario(scenario);
  const errors = issues.filter((i) => i.level === "error");
  return (
    <Modal
      title="Włącz scenariusz"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="gtm-btn" onClick={onClose}>
            Anuluj
          </button>
          <button
            type="button"
            className="gtm-btn gtm-btn--primary"
            disabled={busy || errors.length > 0}
            onClick={() => onPublish({ name: name.trim() || `Wersja ${nextN}`, description: description.trim() })}
          >
            {busy ? "Włączanie…" : "Włącz i wyślij do oceny"}
          </button>
        </>
      }
    >
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        Włączony scenariusz działa na prawdziwych danych: ocena uruchomi go na wszystkich zgłoszeniach, także tych, których nie widać w danych testowych. Każde kolejne włączenie zmniejsza punkty o 10%
        (najwyżej o 30%).
      </p>
      <Field label="Nazwa wersji" htmlFor="pub-name">
        <input id="pub-name" className="gtm-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Opis zmian" htmlFor="pub-desc">
        <textarea id="pub-desc" className="gtm-textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </Field>
      {issues.length > 0 && (
        <div className="gtm-card">
          <div className="gtm-card__head">
            <h3>{errors.length ? `Błędy do poprawienia (${errors.length})` : "Ostrzeżenia"}</h3>
          </div>
          <ul className="auto-msgs" style={{ padding: "8px 16px" }}>
            {issues.map((i, k) => (
              <li key={k} className={i.level === "error" ? "auto-msgs--error" : ""}>
                <strong>
                  {i.module ? `Moduł ${i.module}: ` : ""}
                  {explainError(i.message).title}
                </strong>
                <p>{explainError(i.message).what}</p>
                <p>
                  <strong>Jak naprawić:</strong> {explainError(i.message).fix}
                </p>
                {i.module ? (
                  <div className="auto-explain__actions">
                    <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onShowModule(i.module!, explainError(i.message).title, explainError(i.message).fix)}>
                      👉 Pokaż gdzie
                    </button>
                    <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onOpenModule(i.module!)}>
                      Otwórz ustawienia modułu {i.module}
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

function TestData({ opened, onPick, onClose }: { opened: OpenedAuto; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Modal title="Dane testowe: odpowiedzi z formularza" onClose={onClose} wide>
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        To przykładowe zgłoszenia do testów. Ocena sprawdza też kilka zgłoszeń, których tu nie ma: prompt ma działać ogólnie.
      </p>
      <ul className="auto-msgs">
        {opened.scenario.records.map((r) => (
          <li key={r.id}>
            <strong>
              {r.fields.imie || "(bez imienia)"} · {r.fields.email || "(bez e-maila)"}
            </strong>{" "}
            <span className="gtm-small gtm-muted">{r.fields.data}</span>
            <div className="gtm-small">
              <strong>{r.fields.temat}</strong>: {r.fields.wiadomosc}
            </div>
            <button
              type="button"
              className="gtm-btn gtm-btn--text gtm-btn--small"
              onClick={() => {
                onPick(r.id);
                onClose();
              }}
            >
              Uruchamiaj na tym zgłoszeniu
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function BriefModal({ opened, onClose }: { opened: OpenedAuto; onClose: () => void }) {
  const s = opened.scenario;
  return (
    <Modal
      title={`Brief: ${s.title}`}
      onClose={onClose}
      wide
      footer={
        <button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>
          Do pracy
        </button>
      }
    >
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        <strong>{s.client.name}.</strong> {s.client.about}
      </p>
      {s.brief.paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>Wymagania</h3>
      <ul className="gtm-brief-steps" style={{ listStyle: "disc" }}>
        {s.brief.requirements.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      {s.steps.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>Krok po kroku</h3>
          <ol className="gtm-brief-steps">
            {s.steps.map((st, i) => (
              <li key={i}>
                <strong>{st.title}</strong>
                <ul>
                  {st.detail.map((d, k) => (
                    <li key={k}>{d}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </>
      )}
      {s.brief.tips.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>Wskazówki</h3>
          <ul className="gtm-brief-steps" style={{ listStyle: "disc" }}>
            {s.brief.tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}
