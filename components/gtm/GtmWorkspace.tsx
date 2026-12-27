"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Grade } from "@/lib/ads/model";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import { buildUtmUrl } from "@/lib/gtm/checks";
import { TAG_DEFS, TRIGGER_DEFS, VARIABLE_DEFS } from "@/lib/gtm/defs";
import { installStatus, validateContainer } from "@/lib/gtm/engine";
import type { StepProgress } from "@/lib/gtm/grade";
import type { Vars } from "@/lib/gtm/i18n";
import type { GtmStep } from "@/lib/gtm/scenario-types";
import { stable } from "@/lib/gtm/stable";
import { saveVariable } from "@/lib/gtm/variables";
import { allTriggers, type Container, type GtmDoc, type Tag, type Trigger, type UtmLink, type Variable } from "@/lib/gtm/model";
import { BuiltInsConfig, TagEditor, TriggerEditor, VariableEditor, triggerSummary } from "./editors";
import { Preview, PreviewConnect } from "./Preview";
import { useGt, useGtmLang } from "./i18n";
import { SiteCodeView } from "./SiteCode";
import { GradeSteps, NextStepCard, StepsPanel } from "./steps";
import { GtmLangSwitch, Modal, TagIcon, TriggerChip, TriggerIcon, VarIcon, ago } from "./ui";
import { useGtmWorkspace } from "./useGtmWorkspace";

type View = "overview" | "tags" | "triggers" | "variables" | "folders" | "templates" | "utm" | "site";
type Top = "workspace" | "versions" | "admin";
type Editing = { kind: "tag"; item: Tag | null } | { kind: "trigger"; item: Trigger | null } | { kind: "variable"; item: Variable | null } | null;

type Change = { kind: "Tag" | "Reguła" | "Zmienna" | "Link UTM" | "Kod strony"; name: string; change: "Dodano" | "Zmieniono" | "Usunięto" };

export function changesOf(doc: GtmDoc, base: GtmDoc | null): Change[] {
  const out: Change[] = [];
  const cmp = <T extends { id: string; name?: string }>(kind: Change["kind"], now: T[], before: T[], label: (x: T) => string) => {
    for (const x of now) {
      const b = before.find((y) => y.id === x.id);
      if (!b) out.push({ kind, name: label(x), change: "Dodano" });
      else if (stable(b) !== stable(x)) out.push({ kind, name: label(x), change: "Zmieniono" });
    }
    for (const b of before) if (!now.some((x) => x.id === b.id)) out.push({ kind, name: label(b), change: "Usunięto" });
  };
  const bc = base?.container;
  cmp("Tag", doc.container.tags, bc?.tags ?? [], (x) => x.name);
  cmp("Reguła", doc.container.triggers, bc?.triggers ?? [], (x) => x.name);
  cmp("Zmienna", doc.container.variables, bc?.variables ?? [], (x) => x.name);
  if (base && stable([...base.container.builtIns].sort()) !== stable([...doc.container.builtIns].sort())) out.push({ kind: "Zmienna", name: "Zmienne wbudowane", change: "Zmieniono" });
  cmp("Link UTM", doc.utm, base?.utm ?? [], (x) => x.id);
  if ((doc.site?.html ?? "") !== (base?.site?.html ?? "")) out.push({ kind: "Kod strony", name: "szablon.html", change: "Zmieniono" });
  return out;
}

type T = (pl: string, vars?: Vars) => string;

/** Wiersz tabeli zmian w języku ucznia (nazwy elementów zostają, jak je wpisano). */
function changeRow(t: T, x: Change): { name: string; kind: string; change: string } {
  const kind = { Tag: t("Tag"), Reguła: t("Reguła"), Zmienna: t("Zmienna"), "Link UTM": t("Link UTM"), "Kod strony": t("Kod strony") }[x.kind];
  const change = { Dodano: t("Dodano"), Zmieniono: t("Zmieniono"), Usunięto: t("Usunięto") }[x.change];
  const builtIns = x.kind === "Zmienna" && x.change === "Zmieniono" && x.name === "Zmienne wbudowane";
  return { name: builtIns ? t("Zmienne wbudowane") : x.name, kind, change };
}

export function GtmWorkspace({ backend, opened, onBack, extra, onChanged }: { backend: GtmBackend; opened: OpenedGtm; onBack?: () => void; extra?: ReactNode; onChanged?: () => void }) {
  const ws = useGtmWorkspace({ backend, opened, onChanged });
  const s = opened.scenario;
  const c = ws.doc.container;
  const [view, setView] = useState<View>(s.kind === "utm" ? "utm" : "overview");
  const [top, setTop] = useState<Top>("workspace");
  const [editing, setEditing] = useState<Editing>(null);
  const [builtIns, setBuiltIns] = useState(false);
  const [connect, setConnect] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; container: Container } | null>(null);
  const [submit, setSubmit] = useState(false);
  const [brief, setBrief] = useState(opened.versions.length === 0 && opened.publishes === 0);
  const [report, setReport] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [progress, setProgress] = useState<StepProgress[] | null>(null);
  const [progressBusy, setProgressBusy] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const t = useGt();
  const docRef = useRef(ws.doc);
  useEffect(() => {
    docRef.current = ws.doc;
  }, [ws.doc]);

  const setContainer = useCallback((f: (c: Container) => Container) => ws.setDoc((d) => ({ ...d, container: f(d.container) })), [ws]);
  const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

  // Punkt odniesienia przed pierwszą publikacją: start z chwili otwarcia (po zmianie języka nazwy w starcie są przełożone,
  // a szkic ma nazwy z pierwszego otwarcia, więc porównanie z nowym startem pokazałoby fałszywe zmiany).
  const [startBase] = useState(opened.scenario.start);
  const changes = useMemo(() => changesOf(ws.doc, ws.live ?? (opened.versions.length ? null : startBase)), [ws.doc, ws.live, opened.versions.length, startBase]);
  const liveVersion = ws.versions.at(-1);

  const checkProgress = async () => {
    setProgressBusy(true);
    setProgressError(null);
    try {
      await ws.flush();
      const r = await backend.progress(s.id, docRef.current);
      if (r.ok) setProgress(r.steps);
      else setProgressError(t(r.error));
    } catch {
      setProgressError(t("Brak połączenia z serwerem: spróbuj za chwilę."));
    } finally {
      setProgressBusy(false);
    }
  };
  // Tylko szkic: wersje, liczba publikacji i najlepszy wynik zostają. Zapis idzie zwykłym autozapisem.
  const restart = () => {
    if (!confirm(t("Zacząć zadanie od nowa? Obecny kontener zastąpi stan początkowy. Opublikowane wersje i najlepszy wynik zostają."))) return;
    ws.setDoc(structuredClone(s.start));
    setProgress(null);
    setEditing(null);
  };
  const installed = !s.install || installStatus(ws.doc.site?.html ?? "", c.publicId).head;

  const nav: { id: View; label: string; count?: number; hide?: boolean }[] = [
    { id: "site", label: t("Kod strony"), hide: !s.install },
    { id: "utm", label: t("Linki UTM"), hide: s.kind !== "utm" },
    { id: "overview", label: t("Przegląd") },
    { id: "tags", label: t("Tagi"), count: c.tags.length },
    { id: "triggers", label: t("Reguły"), count: c.triggers.length },
    { id: "variables", label: t("Zmienne"), count: c.variables.length },
    { id: "folders", label: t("Foldery") },
    { id: "templates", label: t("Szablony") },
  ];

  const saveLabel = ws.saveState === "saved" ? t("Zapisano") : ws.saveState === "saving" ? t("Zapisywanie…") : ws.saveState === "dirty" ? t("Niezapisane zmiany") : t("Błąd zapisu");

  return (
    <div className="gtm-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">{t("Symulator do nauki")}</span>
        <span className="gtm-learn__title">{s.title}</span>
        <span className={`gtm-learn__save${ws.saveState === "error" ? " gtm-learn__save--error" : ""}`}>{saveLabel}</span>
        <button type="button" onClick={() => setBrief(true)}>
          {t("Brief i plan pomiaru")}
        </button>
        {s.steps.length > 0 && (
          <button type="button" onClick={() => setStepsOpen(true)}>
            {t("Kroki i podpowiedzi")}
          </button>
        )}
        <GtmLangSwitch />
        {ws.grade && (
          <button type="button" onClick={() => setReport(true)}>
            {t("Ocena: {pct}%", { pct: ws.grade.pct })}
          </button>
        )}
        {!backend.local && (
          <button type="button" onClick={restart}>
            {t("Zacznij od nowa")}
          </button>
        )}
        {extra}
        {onBack && (
          <button type="button" onClick={async () => (await ws.flush(), onBack())}>
            {t("← Lista zadań")}
          </button>
        )}
      </div>

      <header className="gtm-head">
        <div className="gtm-head__app">
          <span className="gtm-head__mark" aria-hidden>
            ◆
          </span>
          <span>{t("Menedżer tagów")}</span>
        </div>
        <div className="gtm-head__crumb">
          <small>{t("Wszystkie konta › {name}", { name: s.client.name })}</small>
          <strong>{c.name}</strong>
        </div>
        <span className="gtm-head__spacer" />
        <span className="gtm-head__id">{c.publicId}</span>
      </header>

      <div className="gtm-tabs" role="tablist">
        {(
          [
            ["workspace", t("Obszar roboczy")],
            ["versions", t("Wersje")],
            ["admin", t("Administracja")],
          ] as [Top, string][]
        ).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={top === k} onClick={() => setTop(k)}>
            {l}
          </button>
        ))}
        <div className="gtm-tabs__right">
          <span className="gtm-small gtm-muted">{t("Zmiany w obszarze roboczym: {n}", { n: changes.length })}</span>
          <button type="button" className="gtm-btn" onClick={() => setConnect(s.previewUrl)}>
            {t("Podgląd")}
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={() => setSubmit(true)}>
            {t("Prześlij")}
          </button>
        </div>
      </div>

      {ws.message && (
        <div className={`gtm-msg${ws.message.kind === "error" ? " gtm-msg--error" : ""}`}>
          {ws.message.text}
          {ws.message.restore && (
            <button type="button" className="gtm-btn gtm-btn--small" onClick={ws.message.restore}>
              {t("Przywróć moją wersję")}
            </button>
          )}
          <button type="button" onClick={() => ws.setMessage(null)}>
            OK
          </button>
        </div>
      )}

      {top === "workspace" && (
        <div className="gtm-body">
          <nav className="gtm-nav" aria-label={t("Obszar roboczy")}>
            <div className="gtm-nav__ws">
              <small>{t("Bieżący obszar roboczy")}</small>
              <strong>Default Workspace</strong>
            </div>
            {nav
              .filter((n) => !n.hide)
              .map((n) => (
                <button key={n.id} type="button" aria-current={view === n.id ? "page" : undefined} onClick={() => setView(n.id)}>
                  {n.label}
                  {n.count !== undefined && <span className="gtm-nav__count">{n.count}</span>}
                </button>
              ))}
          </nav>
          <main className="gtm-main">
            {view === "overview" && s.steps.length > 0 && <NextStepCard steps={s.steps} progress={progress} onOpen={() => setStepsOpen(true)} />}
            {view === "overview" && (
              <Overview
                lead={s.lead}
                changes={changes}
                liveVersion={liveVersion?.name ? t("Wersja {n}: {name}", { n: liveVersion.n, name: liveVersion.name }) : liveVersion ? t("Wersja {n}", { n: liveVersion.n }) : null}
                onNewTag={() => setEditing({ kind: "tag", item: null })}
                onBrief={() => setBrief(true)}
              />
            )}
            {view === "tags" && <TagsView container={c} onOpen={(t) => setEditing({ kind: "tag", item: t })} onNew={() => setEditing({ kind: "tag", item: null })} />}
            {view === "triggers" && <TriggersView container={c} onOpen={(t) => setEditing({ kind: "trigger", item: t })} onNew={() => setEditing({ kind: "trigger", item: null })} />}
            {view === "variables" && <VariablesView container={c} onOpen={(v) => setEditing({ kind: "variable", item: v })} onNew={() => setEditing({ kind: "variable", item: null })} onBuiltIns={() => setBuiltIns(true)} />}
            {view === "folders" && <FoldersView container={c} />}
            {view === "templates" && <TemplatesView />}
            {view === "site" && (
              <SiteCodeView
                doc={ws.doc}
                onChange={(html) => ws.setDoc((d) => ({ ...d, site: { html } }))}
                onAdmin={() => setTop("admin")}
                onPreview={() => setConnect(s.previewUrl)}
              />
            )}
            {view === "utm" && <UtmView doc={ws.doc} tasks={s.utmTasks ?? []} onChange={(utm) => ws.setDoc((d) => ({ ...d, utm }))} onPreview={(url) => setConnect(url)} />}
          </main>
        </div>
      )}
      {top === "versions" && <VersionsView versions={ws.versions} grade={ws.grade} onReport={() => setReport(true)} />}
      {top === "admin" && (
        <AdminView
          container={c}
          siteDomain={s.site === "szprycha" ? "szprycha.pl" : "lumiswiece.pl"}
          install={!!s.install}
          onSite={() => {
            setTop("workspace");
            setView("site");
          }}
        />
      )}

      {editing?.kind === "tag" && (
        <TagEditor
          container={c}
          initial={editing.item}
          onClose={() => setEditing(null)}
          onAddTrigger={(t) => setContainer((x) => ({ ...x, triggers: upsert(x.triggers, t) }))}
          onDelete={(id) => {
            setContainer((x) => ({ ...x, tags: x.tags.filter((t) => t.id !== id) }));
            setEditing(null);
          }}
          onSave={(t) => {
            setContainer((x) => ({ ...x, tags: upsert(x.tags, t) }));
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "trigger" && (
        <TriggerEditor
          container={c}
          initial={editing.item}
          onClose={() => setEditing(null)}
          onDelete={(id) => {
            setContainer((x) => ({ ...x, triggers: x.triggers.filter((t) => t.id !== id) }));
            setEditing(null);
          }}
          onSave={(t) => {
            setContainer((x) => ({ ...x, triggers: upsert(x.triggers, t) }));
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "variable" && (
        <VariableEditor
          container={c}
          initial={editing.item}
          onClose={() => setEditing(null)}
          onDelete={(id) => {
            setContainer((x) => ({ ...x, variables: x.variables.filter((v) => v.id !== id) }));
            setEditing(null);
          }}
          onSave={(v) => {
            setContainer((x) => saveVariable(x, v));
            setEditing(null);
          }}
        />
      )}
      {builtIns && <BuiltInsConfig enabled={c.builtIns} onChange={(b) => setContainer((x) => ({ ...x, builtIns: b }))} onClose={() => setBuiltIns(false)} />}
      {connect !== null && (
        <PreviewConnect
          siteId={s.site}
          defaultUrl={connect}
          utm={s.kind === "utm" ? ws.doc.utm : undefined}
          onClose={() => setConnect(null)}
          onConnect={(url) => {
            setConnect(null);
            setPreview({ url, container: docRef.current.container });
          }}
        />
      )}
      {preview && (
        <Preview
          container={preview.container}
          siteId={s.site}
          url={preview.url}
          installed={installed}
          onClose={() => setPreview(null)}
          getContainer={() => docRef.current.container}
          getInstalled={() => !s.install || installStatus(docRef.current.site?.html ?? "", docRef.current.container.publicId).head}
        />
      )}
      {stepsOpen && <StepsPanel steps={s.steps} progress={progress} busy={progressBusy} error={progressError} onCheck={() => void checkProgress()} onClose={() => setStepsOpen(false)} />}
      {submit && (
        <SubmitDialog
          doc={ws.doc}
          changes={changes}
          busy={ws.busy}
          utmOnly={s.kind === "utm"}
          nextVersion={(liveVersion?.n ?? 0) + 1}
          publishes={ws.publishes}
          onClose={() => setSubmit(false)}
          onPublish={async (meta) => {
            const ok = await ws.publish(meta);
            if (ok) {
              setSubmit(false);
              setReport(true);
            }
          }}
          serverIssues={ws.issues}
        />
      )}
      {brief && <BriefModal opened={opened} onClose={() => setBrief(false)} />}
      {report && ws.grade && <ReportModal grade={ws.grade} maxPoints={s.maxPoints} publishes={ws.publishes} steps={s.steps} onClose={() => setReport(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ widoki */

function Overview({ lead, changes, liveVersion, onNewTag, onBrief }: { lead: string; changes: Change[]; liveVersion: string | null; onNewTag: () => void; onBrief: () => void }) {
  const t = useGt();
  return (
    <>
      <div className="gtm-overview">
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>{t("Nowy tag")}</h3>
          </div>
          <div className="gtm-card__body">
            <p className="gtm-muted" style={{ marginTop: 0 }}>
              {t("Wybierz z ponad 50 typów tagów")}
            </p>
            <button type="button" className="gtm-btn" onClick={onNewTag}>
              {t("Dodaj nowy tag")}
            </button>
          </div>
        </section>
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>{t("Opis zadania")}</h3>
          </div>
          <div className="gtm-card__body">
            <p style={{ marginTop: 0 }}>{lead}</p>
            <button type="button" className="gtm-btn gtm-btn--text" onClick={onBrief}>
              {t("Brief i plan pomiaru")}
            </button>
          </div>
        </section>
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>{t("Wersja kontenera")}</h3>
          </div>
          <div className="gtm-card__body">
            {liveVersion ? (
              <>
                <div className="gtm-muted gtm-small">{t("Opublikowana wersja")}</div>
                <strong>{liveVersion}</strong>
              </>
            ) : (
              <span className="gtm-muted">{t("Kontener nie jest jeszcze opublikowany.")}</span>
            )}
          </div>
        </section>
      </div>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h3>{t("Zmiany w obszarze roboczym")}</h3>
          <span className="gtm-stat" style={{ fontSize: 22 }}>
            {changes.length}
          </span>
        </div>
        {changes.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>{t("Nazwa")}</th>
                <th>{t("Typ")}</th>
                <th>{t("Zmiana")}</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((ch, i) => {
                const x = changeRow(t, ch);
                return (
                  <tr key={i}>
                    <td>{x.name}</td>
                    <td>{x.kind}</td>
                    <td>{x.change}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">{t("Ten obszar roboczy nie ma zmian.")}</div>
        )}
      </section>
    </>
  );
}

function ListHead({ title, onNew, newLabel, q, setQ }: { title: string; onNew?: () => void; newLabel?: string; q: string; setQ: (v: string) => void }) {
  const t = useGt();
  return (
    <div className="gtm-card__head">
      <h2>{title}</h2>
      <input className="gtm-search" placeholder={t("Szukaj")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Szukaj: {title}", { title })} />
      {onNew && (
        <button type="button" className="gtm-btn gtm-btn--primary" onClick={onNew}>
          {newLabel ?? t("Nowy")}
        </button>
      )}
    </div>
  );
}

function TagsView({ container, onOpen, onNew }: { container: Container; onOpen: (t: Tag) => void; onNew: () => void }) {
  const [q, setQ] = useState("");
  const list = container.tags.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  const trig = (id: string) => allTriggers(container).find((x) => x.id === id);
  const t = useGt();
  return (
    <section className="gtm-card">
      <ListHead title={t("Tagi")} onNew={onNew} q={q} setQ={setQ} />
      {list.length ? (
        <div style={{ overflowX: "auto" }}>
          <table className="gtm-table">
            <thead>
              <tr>
                <th>{t("Nazwa")}</th>
                <th>{t("Typ")}</th>
                <th>{t("Reguły uruchamiające")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((tg) => (
                <tr key={tg.id} className="gtm-row" onClick={() => onOpen(tg)}>
                  <td>
                    <button type="button" className="gtm-link" onClick={() => onOpen(tg)}>
                      {tg.name}
                    </button>
                    {tg.paused && <span className="gtm-badge gtm-badge--warn">{t("Wstrzymany")}</span>}
                    {tg.consent.mode === "require" && <span className="gtm-badge">{t("zgoda: {types}", { types: tg.consent.types.join(", ") })}</span>}
                  </td>
                  <td>
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <TagIcon type={tg.type} size={22} />
                      {t(TAG_DEFS[tg.type].label)}
                    </span>
                  </td>
                  <td>
                    {tg.firing.map((id) => {
                      const x = trig(id);
                      return x ? <TriggerChip key={id} type={x.type} name={x.name} /> : null;
                    })}
                    {tg.blocking.map((id) => {
                      const x = trig(id);
                      return x ? <TriggerChip key={id} type={x.type} name={x.name} block /> : null;
                    })}
                    {!tg.firing.length && <span className="gtm-badge gtm-badge--warn">{t("brak reguły")}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="gtm-empty">
          {t("Ten kontener nie ma tagów.")}{" "}
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
            {t("Dodaj nowy tag")}
          </button>
        </div>
      )}
    </section>
  );
}

function TriggersView({ container, onOpen, onNew }: { container: Container; onOpen: (t: Trigger) => void; onNew: () => void }) {
  const [q, setQ] = useState("");
  const list = container.triggers.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  const t = useGt();
  return (
    <section className="gtm-card">
      <ListHead title={t("Reguły")} onNew={onNew} newLabel={t("Nowa")} q={q} setQ={setQ} />
      {list.length ? (
        <div style={{ overflowX: "auto" }}>
          <table className="gtm-table">
            <thead>
              <tr>
                <th>{t("Nazwa")}</th>
                <th>{t("Typ zdarzenia")}</th>
                <th>{t("Filtry")}</th>
                <th>{t("Tagi")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((tr) => {
                const tags = container.tags.filter((x) => x.firing.includes(tr.id) || x.blocking.includes(tr.id)).length;
                return (
                  <tr key={tr.id} className="gtm-row" onClick={() => onOpen(tr)}>
                    <td>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                        <TriggerIcon type={tr.type} size={22} />
                        <button type="button" className="gtm-link" onClick={() => onOpen(tr)}>
                          {tr.name}
                        </button>
                      </span>
                    </td>
                    <td>{t(TRIGGER_DEFS[tr.type].label)}</td>
                    <td className="gtm-small">{triggerSummary(tr, t).replace(`${t(TRIGGER_DEFS[tr.type].label)}: `, "").replace(t(TRIGGER_DEFS[tr.type].label), "")}</td>
                    <td>{tags}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="gtm-empty">
          {t("Ten kontener nie ma reguł.")}{" "}
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
            {t("Utwórz regułę")}
          </button>
        </div>
      )}
    </section>
  );
}

function VariablesView({ container, onOpen, onNew, onBuiltIns }: { container: Container; onOpen: (v: Variable) => void; onNew: () => void; onBuiltIns: () => void }) {
  const [q, setQ] = useState("");
  const list = container.variables.filter((v) => v.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  const t = useGt();
  return (
    <>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Zmienne wbudowane")}</h2>
          <button type="button" className="gtm-btn" onClick={onBuiltIns}>
            {t("Skonfiguruj")}
          </button>
        </div>
        <div className="gtm-card__body" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {container.builtIns.map((b) => (
            <span key={b} className="gtm-chip">
              <VarIcon type="builtin" size={18} />
              {b}
            </span>
          ))}
        </div>
      </section>
      <section className="gtm-card">
        <ListHead title={t("Zmienne zdefiniowane przez użytkownika")} onNew={onNew} newLabel={t("Nowa")} q={q} setQ={setQ} />
        {list.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>{t("Nazwa")}</th>
                <th>{t("Typ")}</th>
                <th>{t("Wartość")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((v) => (
                <tr key={v.id} className="gtm-row" onClick={() => onOpen(v)}>
                  <td>
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <VarIcon type={v.type} size={22} />
                      <button type="button" className="gtm-link" onClick={() => onOpen(v)}>
                        {v.name}
                      </button>
                    </span>
                  </td>
                  <td>{t(VARIABLE_DEFS[v.type].label)}</td>
                  <td className="gtm-small" style={{ fontFamily: "var(--gtm-mono)", wordBreak: "break-all" }}>
                    {v.type === "dlv" ? v.dlvName : v.type === "constant" ? v.value : v.type === "url" ? `${v.urlComponent}${v.queryKey ? `: ${v.queryKey}` : ""}${v.urlSource ? ` (${v.urlSource})` : ""}` : t("{input} → {n} wierszy", { input: v.input ?? "", n: (v.rows ?? []).length })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">
            {t("Ten kontener nie ma zmiennych zdefiniowanych przez użytkownika.")}{" "}
            <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
              {t("Utwórz zmienną")}
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function FoldersView({ container }: { container: Container }) {
  const t = useGt();
  return (
    <section className="gtm-card">
      <div className="gtm-card__head">
        <h2>{t("Foldery")}</h2>
        <button type="button" className="gtm-btn" disabled title={t("Foldery są poza symulatorem")}>
          {t("Nowy folder")}
        </button>
      </div>
      <div className="gtm-card__body">
        <p className="gtm-muted" style={{ marginTop: 0 }}>
          {t("Foldery porządkują tagi, reguły i zmienne (np. „Meta”, „GA4”). W symulatorze wszystko jest w folderze „Elementy bez przypisanego folderu”.")}
        </p>
        <strong>{t("Elementy bez przypisanego folderu")}</strong>
        <ul>
          {container.tags.map((tg) => (
            <li key={tg.id}>{t("Tag: {name}", { name: tg.name })}</li>
          ))}
          {container.triggers.map((tr) => (
            <li key={tr.id}>{t("Reguła: {name}", { name: tr.name })}</li>
          ))}
          {container.variables.map((v) => (
            <li key={v.id}>{t("Zmienna: {name}", { name: v.name })}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TemplatesView() {
  const t = useGt();
  return (
    <>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Szablony tagów")}</h2>
          <button type="button" className="gtm-btn" disabled title={t("Galeria jest poza symulatorem")}>
            {t("Wyszukaj w galerii")}
          </button>
        </div>
        <table className="gtm-table">
          <thead>
            <tr>
              <th>{t("Nazwa")}</th>
              <th>{t("Autor")}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Facebook Pixel</td>
              <td>facebookarchive ({t("Galeria szablonów społeczności")})</td>
            </tr>
            <tr>
              <td>TikTok Pixel</td>
              <td>TikTok ({t("Galeria szablonów społeczności")})</td>
            </tr>
            <tr>
              <td>{t(TAG_DEFS.clarity.label)}</td>
              <td>Microsoft ({t("Galeria szablonów społeczności")})</td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Szablony zmiennych")}</h2>
        </div>
        <div className="gtm-empty">{t("Brak szablonów zmiennych.")}</div>
      </section>
    </>
  );
}

function VersionsView({ versions, grade, onReport }: { versions: OpenedGtm["versions"]; grade: Grade | null; onReport: () => void }) {
  const t = useGt();
  return (
    <main className="gtm-main" style={{ maxWidth: 1100, margin: "0 auto" }}>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Wersje")}</h2>
          {grade && (
            <button type="button" className="gtm-btn" onClick={onReport}>
              {t("Ocena ostatniej publikacji")}
            </button>
          )}
        </div>
        {versions.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>{t("Wersja")}</th>
                <th>{t("Nazwa")}</th>
                <th>{t("Opis")}</th>
                <th>{t("Opublikowano")}</th>
              </tr>
            </thead>
            <tbody>
              {[...versions].reverse().map((v, i) => (
                <tr key={v.n}>
                  <td>
                    {v.n}
                    {i === 0 && <span className="gtm-badge gtm-badge--ok">{t("Aktywna")}</span>}
                  </td>
                  <td>{v.name || <span className="gtm-muted">{t("(bez nazwy)")}</span>}</td>
                  <td className="gtm-small">{v.description}</td>
                  <td className="gtm-small">{ago(v.at, t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">{t("Nie ma jeszcze żadnej wersji. Kliknij „Prześlij”, żeby opublikować kontener.")}</div>
        )}
      </section>
    </main>
  );
}

function CopyButton({ text }: { text: string }) {
  const t = useGt();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="gtm-btn gtm-btn--small"
      onClick={() => {
        void navigator.clipboard
          ?.writeText(text)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          })
          .catch(() => undefined);
      }}
    >
      {done ? t("Skopiowano ✓") : t("Kopiuj kod")}
    </button>
  );
}

function AdminView({ container, siteDomain, install, onSite }: { container: Container; siteDomain: string; install: boolean; onSite: () => void }) {
  const t = useGt();
  const head = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${container.publicId}');</script>
<!-- End Google Tag Manager -->`;
  const body = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${container.publicId}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
  return (
    <main className="gtm-main" style={{ maxWidth: 1100, margin: "0 auto" }}>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Zainstaluj Menedżera tagów Google")}</h2>
        </div>
        <div className="gtm-card__body">
          <p>
            {t("Wklej ten kod jak najwyżej w sekcji <head> każdej strony:")} <CopyButton text={head} />
          </p>
          <pre className="gtm-code">{head}</pre>
          <p>
            {t("Ten kod wklej zaraz po otwierającym tagu <body>:")} <CopyButton text={body} />
          </p>
          <pre className="gtm-code">{body}</pre>
          {install ? (
            <p>
              {t("W tym zadaniu kontenera jeszcze nie ma na stronie {domain}. Skopiuj oba kody i wklej je w szablonie sklepu.", { domain: siteDomain })}{" "}
              <button type="button" className="gtm-btn gtm-btn--primary gtm-btn--small" onClick={onSite}>
                {t("Otwórz kod strony")}
              </button>
            </p>
          ) : (
            <p className="gtm-muted gtm-small">{t("W symulatorze kontener jest już zainstalowany na {domain}. W prawdziwym sklepie robi to programista albo wtyczka (np. do WooCommerce, Shopera, Shopify).", { domain: siteDomain })}</p>
          )}
        </div>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>{t("Ustawienia kontenera")}</h2>
        </div>
        <div className="gtm-card__body">
          <table className="gtm-kv">
            <tbody>
              <tr>
                <th>{t("Nazwa kontenera")}</th>
                <td>{container.name}</td>
              </tr>
              <tr>
                <th>{t("Identyfikator kontenera")}</th>
                <td>{container.publicId}</td>
              </tr>
              <tr>
                <th>{t("Platforma docelowa")}</th>
                <td>{t("Sieć")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

/* ------------------------------------------------------------------ UTM */

function UtmView({ doc, tasks, onChange, onPreview }: { doc: GtmDoc; tasks: { id: string; label: string; context: string }[]; onChange: (u: UtmLink[]) => void; onPreview: (url: string) => void }) {
  const set = (id: string, patch: Partial<UtmLink>) => {
    const exists = doc.utm.some((l) => l.id === id);
    const base: UtmLink = { id, url: "", source: "", medium: "", campaign: "", content: "", term: "" };
    onChange(exists ? doc.utm.map((l) => (l.id === id ? { ...l, ...patch } : l)) : [...doc.utm, { ...base, ...patch }]);
  };
  const t = useGt();
  return (
    <>
      <h1>{t("Kreator adresów URL kampanii")}</h1>
      <p className="gtm-muted" style={{ marginTop: -8 }}>
        {t("Uzupełnij pola, a kreator doda parametry UTM do adresu. Sprawdź każdy link w podglądzie: zakładka GA4 pokaże źródło, medium i kanał.")}
      </p>
      {tasks.map((task) => {
        const l = doc.utm.find((x) => x.id === task.id) ?? { id: task.id, url: "", source: "", medium: "", campaign: "", content: "", term: "" };
        const url = buildUtmUrl(l);
        const f = (key: keyof UtmLink, label: string, help: string, wide?: boolean) => (
          <div className={`gtm-field${wide ? " gtm-utm__url" : ""}`}>
            <label htmlFor={`${task.id}-${key}`}>{label}</label>
            <input id={`${task.id}-${key}`} className="gtm-input gtm-input--mono" value={l[key]} onChange={(e) => set(task.id, { [key]: e.target.value })} placeholder={help} />
          </div>
        );
        return (
          <section key={task.id} className="gtm-card">
            <div className="gtm-card__head">
              <h3>{task.label}</h3>
            </div>
            <div className="gtm-card__body">
              <p className="gtm-muted" style={{ marginTop: 0 }}>
                {task.context}
              </p>
              <div className="gtm-utm">
                {f("url", t("Adres URL witryny *"), "https://lumiswiece.pl/…", true)}
                {f("source", t("Źródło kampanii (utm_source) *"), t("np. google, facebook"))}
                {f("medium", t("Medium kampanii (utm_medium) *"), t("np. cpc, referral"))}
                {f("campaign", t("Nazwa kampanii (utm_campaign) *"), t("np. promocja_wiosna"))}
                {f("content", t("Treść kampanii (utm_content)"), t("rozróżnia linki i kreacje"))}
                {f("term", t("Hasło kampanii (utm_term)"), "")}
              </div>
              <div className="gtm-utm__result">
                <span className="gtm-small gtm-muted">{t("Wygenerowany adres URL kampanii")}</span>
                <code>{url || t("Uzupełnij adres witryny.")}</code>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="gtm-btn gtm-btn--small" disabled={!url} onClick={() => navigator.clipboard?.writeText(url)}>
                    {t("Kopiuj adres URL")}
                  </button>
                  <button type="button" className="gtm-btn gtm-btn--small" disabled={!url} onClick={() => onPreview(url)}>
                    {t("Otwórz w podglądzie")}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ prześlij, brief, ocena */

function SubmitDialog({
  doc,
  changes,
  busy,
  nextVersion,
  publishes,
  utmOnly,
  onClose,
  onPublish,
  serverIssues,
}: {
  doc: GtmDoc;
  changes: Change[];
  busy: boolean;
  nextVersion: number;
  publishes: number;
  utmOnly: boolean;
  onClose: () => void;
  onPublish: (meta: { name: string; description: string }) => void;
  serverIssues: ReturnType<typeof validateContainer> | null;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const t = useGt();
  const lang = useGtmLang();
  const issues = serverIssues ?? validateContainer(doc.container, lang);
  const errors = utmOnly ? [] : issues.filter((i) => i.level === "error");
  const warnings = utmOnly ? [] : issues.filter((i) => i.level === "warning");
  return (
    <Modal
      title={t("Przesyłanie zmian")}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onClose}>
            {t("Anuluj")}
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" disabled={busy || errors.length > 0} onClick={() => onPublish({ name, description })}>
            {busy ? t("Publikowanie…") : t("Opublikuj")}
          </button>
        </>
      }
    >
      <label className="gtm-radio">
        <input type="radio" checked readOnly />
        <span>
          <strong>{t("Opublikuj i utwórz wersję")}</strong>
          <br />
          <span className="gtm-small gtm-muted">{t("Zmiany trafią na stronę (Wersja {n}) i zostaną ocenione.", { n: nextVersion })}</span>
        </span>
      </label>
      <div className="gtm-field">
        <label htmlFor="v-name">{t("Nazwa wersji")}</label>
        <input id="v-name" className="gtm-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("np. Piksel Meta: lejek zakupowy")} />
      </div>
      <div className="gtm-field">
        <label htmlFor="v-desc">{t("Opis wersji")}</label>
        <textarea id="v-desc" className="gtm-textarea" style={{ minHeight: 70, fontFamily: "inherit" }} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("Co i dlaczego zmieniono")} />
      </div>
      {errors.length > 0 && (
        <>
          <div className="gtm-field__label" style={{ color: "var(--gtm-red)" }}>
            {t("Popraw błędy przed publikacją")}
          </div>
          <ul className="gtm-issues">
            {errors.map((i, k) => (
              <li key={k}>
                <strong>{i.where}:</strong> {i.message}
              </li>
            ))}
          </ul>
        </>
      )}
      {warnings.length > 0 && (
        <ul className="gtm-issues">
          {warnings.map((i, k) => (
            <li key={k} className="gtm-issue--warning">
              <strong>{i.where}:</strong> {i.message}
            </li>
          ))}
        </ul>
      )}
      <div className="gtm-field__label" style={{ marginTop: 12 }}>
        {t("Zmiany w obszarze roboczym ({n})", { n: changes.length })}
      </div>
      {changes.length ? (
        <table className="gtm-table">
          <tbody>
            {changes.map((ch, i) => {
              const x = changeRow(t, ch);
              return (
                <tr key={i}>
                  <td>{x.name}</td>
                  <td>{x.kind}</td>
                  <td>{x.change}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="gtm-muted">{t("Brak zmian od ostatniej wersji.")}</p>
      )}
      {publishes > 0 && <p className="gtm-small gtm-muted">{t("Każda kolejna publikacja obniża maksymalną liczbę punktów o 10% (najwyżej o 30%). Najpierw sprawdź wszystko w podglądzie.")} {t("Liczy się Twój najlepszy wynik.")}</p>}
    </Modal>
  );
}

function BriefModal({ opened, onClose }: { opened: OpenedGtm; onClose: () => void }) {
  const s = opened.scenario;
  const t = useGt();
  return (
    <Modal title={t("Brief: {name}", { name: s.client.name })} onClose={onClose} wide footer={<button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>{t("Do pracy")}</button>}>
      <div className="gtm-brief">
        <p className="gtm-muted">{s.client.about}</p>
        {s.brief.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>{t("Plan pomiaru")}</h3>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("Zdarzenie")}</th>
                <th>{t("Kiedy")}</th>
                <th>{t("Parametry")}</th>
                <th>{t("Dokąd")}</th>
              </tr>
            </thead>
            <tbody>
              {s.brief.plan.map((r, i) => (
                <tr key={i}>
                  <td>
                    <code>{r.event}</code>
                  </td>
                  <td>{r.when}</td>
                  <td>{r.params}</td>
                  <td>{r.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="gtm-ids">
          {s.brief.ids.map((x) => (
            <div key={x.label}>
              <span>{x.label}</span>
              <code>{x.value}</code>
              <button type="button" className="gtm-btn gtm-btn--small gtm-btn--text" onClick={() => navigator.clipboard?.writeText(x.value)}>
                {t("Kopiuj")}
              </button>
            </div>
          ))}
        </div>
        {s.steps.length > 0 && (
          <>
            <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>{t("Krok po kroku")}</h3>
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
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>{t("Wskazówki")}</h3>
        <ul className="gtm-tips">
          {s.brief.tips.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

export function ReportModal({ grade, maxPoints, publishes, steps, note, onClose }: { grade: Grade; maxPoints: number; publishes: number; steps?: GtmStep[]; note?: string; onClose: () => void }) {
  const t = useGt();
  return (
    <Modal title={t("Ocena opublikowanej wersji")} onClose={onClose} wide footer={<button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>{t("Zamknij")}</button>}>
      <GradeView grade={grade} maxPoints={maxPoints} publishes={publishes} steps={steps} note={note} />
    </Modal>
  );
}

/** `note`: opis, co sprawdza ocena (domyślnie tekst symulatora GTM; inne symulatory podają własny). */
export function GradeView({ grade, maxPoints, publishes, steps, note }: { grade: Grade; maxPoints: number; publishes?: number; steps?: GtmStep[]; note?: string }) {
  const t = useGt();
  return (
    <>
      <div className="gtm-score">
        <span className="gtm-score__pct">{grade.pct}%</span>
        <span>
          <strong>{t("{points} / {max} pkt", { points: grade.points, max: maxPoints })}</strong>
          <br />
          <span className="gtm-small gtm-muted">
            {note ?? t("Ocena sprawdza, co tagi naprawdę wysłały na kilku ścieżkach po sklepie (różne produkty, zgoda i odmowa).")}
            {publishes && publishes > 1 ? " " + t("Publikacja nr {n}: punkty pomniejszone o {pct}%.", { n: publishes, pct: Math.min(30, (publishes - 1) * 10) }) : ""}
          </span>
        </span>
      </div>
      <GradeSteps grade={grade} steps={steps} />
    </>
  );
}
