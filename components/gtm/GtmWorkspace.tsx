"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Grade } from "@/lib/ads/model";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import { buildUtmUrl } from "@/lib/gtm/checks";
import { TAG_DEFS, TRIGGER_DEFS, VARIABLE_DEFS } from "@/lib/gtm/defs";
import { validateContainer } from "@/lib/gtm/engine";
import { stable } from "@/lib/gtm/stable";
import { allTriggers, type Container, type GtmDoc, type Tag, type Trigger, type UtmLink, type Variable } from "@/lib/gtm/model";
import { BuiltInsConfig, TagEditor, TriggerEditor, VariableEditor, triggerSummary } from "./editors";
import { Preview, PreviewConnect } from "./Preview";
import { Modal, TagIcon, TriggerChip, TriggerIcon, VarIcon, ago } from "./ui";
import { useGtmWorkspace } from "./useGtmWorkspace";

type View = "overview" | "tags" | "triggers" | "variables" | "folders" | "templates" | "utm";
type Top = "workspace" | "versions" | "admin";
type Editing = { kind: "tag"; item: Tag | null } | { kind: "trigger"; item: Trigger | null } | { kind: "variable"; item: Variable | null } | null;

type Change = { kind: "Tag" | "Reguła" | "Zmienna" | "Link UTM"; name: string; change: "Dodano" | "Zmieniono" | "Usunięto" };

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
  return out;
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
  const docRef = useRef(ws.doc);
  useEffect(() => {
    docRef.current = ws.doc;
  }, [ws.doc]);

  const setContainer = useCallback((f: (c: Container) => Container) => ws.setDoc((d) => ({ ...d, container: f(d.container) })), [ws]);
  const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

  const changes = useMemo(() => changesOf(ws.doc, ws.live ?? (opened.versions.length ? null : opened.scenario.start)), [ws.doc, ws.live, opened.versions.length, opened.scenario.start]);
  const liveVersion = ws.versions.at(-1);

  const nav: { id: View; label: string; count?: number; hide?: boolean }[] = [
    { id: "utm", label: "Linki UTM", hide: s.kind !== "utm" },
    { id: "overview", label: "Przegląd" },
    { id: "tags", label: "Tagi", count: c.tags.length },
    { id: "triggers", label: "Reguły", count: c.triggers.length },
    { id: "variables", label: "Zmienne", count: c.variables.length },
    { id: "folders", label: "Foldery" },
    { id: "templates", label: "Szablony" },
  ];

  const saveLabel = ws.saveState === "saved" ? "Zapisano" : ws.saveState === "saving" ? "Zapisywanie…" : ws.saveState === "dirty" ? "Niezapisane zmiany" : "Błąd zapisu";

  return (
    <div className="gtm-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">{s.title}</span>
        <span className={`gtm-learn__save${ws.saveState === "error" ? " gtm-learn__save--error" : ""}`}>{saveLabel}</span>
        <button type="button" onClick={() => setBrief(true)}>
          Brief i plan pomiaru
        </button>
        {ws.grade && (
          <button type="button" onClick={() => setReport(true)}>
            Ocena: {ws.grade.pct}%
          </button>
        )}
        {extra}
        {onBack && (
          <button type="button" onClick={async () => (await ws.flush(), onBack())}>
            ← Lista zadań
          </button>
        )}
      </div>

      <header className="gtm-head">
        <div className="gtm-head__app">
          <span className="gtm-head__mark" aria-hidden>
            ◆
          </span>
          <span>Menedżer tagów</span>
        </div>
        <div className="gtm-head__crumb">
          <small>Wszystkie konta › {s.client.name}</small>
          <strong>{c.name}</strong>
        </div>
        <span className="gtm-head__spacer" />
        <span className="gtm-head__id">{c.publicId}</span>
      </header>

      <div className="gtm-tabs" role="tablist">
        {(
          [
            ["workspace", "Obszar roboczy"],
            ["versions", "Wersje"],
            ["admin", "Administracja"],
          ] as [Top, string][]
        ).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={top === k} onClick={() => setTop(k)}>
            {l}
          </button>
        ))}
        <div className="gtm-tabs__right">
          <span className="gtm-small gtm-muted">Zmiany w obszarze roboczym: {changes.length}</span>
          <button type="button" className="gtm-btn" onClick={() => setConnect(s.previewUrl)}>
            Podgląd
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={() => setSubmit(true)}>
            Prześlij
          </button>
        </div>
      </div>

      {ws.message && (
        <div className={`gtm-msg${ws.message.kind === "error" ? " gtm-msg--error" : ""}`}>
          {ws.message.text}
          <button type="button" onClick={() => ws.setMessage(null)}>
            OK
          </button>
        </div>
      )}

      {top === "workspace" && (
        <div className="gtm-body">
          <nav className="gtm-nav" aria-label="Obszar roboczy">
            <div className="gtm-nav__ws">
              <small>Bieżący obszar roboczy</small>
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
            {view === "overview" && (
              <Overview
                lead={s.lead}
                changes={changes}
                liveVersion={liveVersion?.name ? `Wersja ${liveVersion.n}: ${liveVersion.name}` : liveVersion ? `Wersja ${liveVersion.n}` : null}
                onNewTag={() => setEditing({ kind: "tag", item: null })}
                onBrief={() => setBrief(true)}
              />
            )}
            {view === "tags" && <TagsView container={c} onOpen={(t) => setEditing({ kind: "tag", item: t })} onNew={() => setEditing({ kind: "tag", item: null })} />}
            {view === "triggers" && <TriggersView container={c} onOpen={(t) => setEditing({ kind: "trigger", item: t })} onNew={() => setEditing({ kind: "trigger", item: null })} />}
            {view === "variables" && <VariablesView container={c} onOpen={(v) => setEditing({ kind: "variable", item: v })} onNew={() => setEditing({ kind: "variable", item: null })} onBuiltIns={() => setBuiltIns(true)} />}
            {view === "folders" && <FoldersView container={c} />}
            {view === "templates" && <TemplatesView />}
            {view === "utm" && <UtmView doc={ws.doc} tasks={s.utmTasks ?? []} onChange={(utm) => ws.setDoc((d) => ({ ...d, utm }))} onPreview={(url) => setConnect(url)} />}
          </main>
        </div>
      )}
      {top === "versions" && <VersionsView versions={ws.versions} grade={ws.grade} onReport={() => setReport(true)} />}
      {top === "admin" && <AdminView container={c} siteDomain={s.site === "szprycha" ? "szprycha.pl" : "lumiswiece.pl"} />}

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
            setContainer((x) => {
              const old = x.variables.find((y) => y.id === v.id);
              // Zmiana nazwy zmiennej: popraw odwołania {{…}} w tagach i warunkach, jak robi GTM.
              const rename = old && old.name !== v.name ? (txt: string) => txt.split(`{{${old.name}}}`).join(`{{${v.name}}}`) : null;
              const tags = rename
                ? x.tags.map((t) => ({
                    ...t,
                    params: Object.fromEntries(
                      Object.entries(t.params).map(([k, p]) => [k, typeof p === "string" ? rename(p) : Array.isArray(p) ? p.map((r) => ({ name: rename(r.name), value: rename(r.value) })) : p]),
                    ),
                  }))
                : x.tags;
              const triggers = rename && old ? x.triggers.map((t) => ({ ...t, conditions: t.conditions.map((cc) => (cc.variable === old.name ? { ...cc, variable: v.name } : cc)) })) : x.triggers;
              return { ...x, tags, triggers, variables: upsert(x.variables, v) };
            });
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
      {preview && <Preview container={preview.container} siteId={s.site} url={preview.url} onClose={() => setPreview(null)} getContainer={() => docRef.current.container} />}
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
      {report && ws.grade && <ReportModal grade={ws.grade} maxPoints={s.maxPoints} publishes={ws.publishes} onClose={() => setReport(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ widoki */

function Overview({ lead, changes, liveVersion, onNewTag, onBrief }: { lead: string; changes: Change[]; liveVersion: string | null; onNewTag: () => void; onBrief: () => void }) {
  return (
    <>
      <div className="gtm-overview">
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>Nowy tag</h3>
          </div>
          <div className="gtm-card__body">
            <p className="gtm-muted" style={{ marginTop: 0 }}>
              Wybierz z ponad 50 typów tagów
            </p>
            <button type="button" className="gtm-btn" onClick={onNewTag}>
              Dodaj nowy tag
            </button>
          </div>
        </section>
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>Opis zadania</h3>
          </div>
          <div className="gtm-card__body">
            <p style={{ marginTop: 0 }}>{lead}</p>
            <button type="button" className="gtm-btn gtm-btn--text" onClick={onBrief}>
              Brief i plan pomiaru
            </button>
          </div>
        </section>
        <section className="gtm-card">
          <div className="gtm-card__head">
            <h3>Wersja kontenera</h3>
          </div>
          <div className="gtm-card__body">
            {liveVersion ? (
              <>
                <div className="gtm-muted gtm-small">Opublikowana wersja</div>
                <strong>{liveVersion}</strong>
              </>
            ) : (
              <span className="gtm-muted">Kontener nie jest jeszcze opublikowany.</span>
            )}
          </div>
        </section>
      </div>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h3>Zmiany w obszarze roboczym</h3>
          <span className="gtm-stat" style={{ fontSize: 22 }}>
            {changes.length}
          </span>
        </div>
        {changes.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Nazwa</th>
                <th>Typ</th>
                <th>Zmiana</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((x, i) => (
                <tr key={i}>
                  <td>{x.name}</td>
                  <td>{x.kind}</td>
                  <td>{x.change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">Ten obszar roboczy nie ma zmian.</div>
        )}
      </section>
    </>
  );
}

function ListHead({ title, onNew, q, setQ }: { title: string; onNew?: () => void; q: string; setQ: (v: string) => void }) {
  return (
    <div className="gtm-card__head">
      <h2>{title}</h2>
      <input className="gtm-search" placeholder="Szukaj" value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Szukaj: ${title}`} />
      {onNew && (
        <button type="button" className="gtm-btn gtm-btn--primary" onClick={onNew}>
          Nowy
        </button>
      )}
    </div>
  );
}

function TagsView({ container, onOpen, onNew }: { container: Container; onOpen: (t: Tag) => void; onNew: () => void }) {
  const [q, setQ] = useState("");
  const list = container.tags.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  const trig = (id: string) => allTriggers(container).find((t) => t.id === id);
  return (
    <section className="gtm-card">
      <ListHead title="Tagi" onNew={onNew} q={q} setQ={setQ} />
      {list.length ? (
        <div style={{ overflowX: "auto" }}>
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Nazwa</th>
                <th>Typ</th>
                <th>Reguły uruchamiające</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id} className="gtm-row" onClick={() => onOpen(t)}>
                  <td>
                    <button type="button" className="gtm-link" onClick={() => onOpen(t)}>
                      {t.name}
                    </button>
                    {t.paused && <span className="gtm-badge gtm-badge--warn">Wstrzymany</span>}
                    {t.consent.mode === "require" && <span className="gtm-badge">zgoda: {t.consent.types.join(", ")}</span>}
                  </td>
                  <td>
                    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                      <TagIcon type={t.type} size={22} />
                      {TAG_DEFS[t.type].label}
                    </span>
                  </td>
                  <td>
                    {t.firing.map((id) => {
                      const x = trig(id);
                      return x ? <TriggerChip key={id} type={x.type} name={x.name} /> : null;
                    })}
                    {t.blocking.map((id) => {
                      const x = trig(id);
                      return x ? <TriggerChip key={id} type={x.type} name={x.name} block /> : null;
                    })}
                    {!t.firing.length && <span className="gtm-badge gtm-badge--warn">brak reguły</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="gtm-empty">
          Ten kontener nie ma tagów.{" "}
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
            Dodaj nowy tag
          </button>
        </div>
      )}
    </section>
  );
}

function TriggersView({ container, onOpen, onNew }: { container: Container; onOpen: (t: Trigger) => void; onNew: () => void }) {
  const [q, setQ] = useState("");
  const list = container.triggers.filter((t) => t.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  return (
    <section className="gtm-card">
      <ListHead title="Reguły" onNew={onNew} q={q} setQ={setQ} />
      {list.length ? (
        <div style={{ overflowX: "auto" }}>
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Nazwa</th>
                <th>Typ zdarzenia</th>
                <th>Filtry</th>
                <th>Tagi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const tags = container.tags.filter((x) => x.firing.includes(t.id) || x.blocking.includes(t.id)).length;
                return (
                  <tr key={t.id} className="gtm-row" onClick={() => onOpen(t)}>
                    <td>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                        <TriggerIcon type={t.type} size={22} />
                        <button type="button" className="gtm-link" onClick={() => onOpen(t)}>
                          {t.name}
                        </button>
                      </span>
                    </td>
                    <td>{TRIGGER_DEFS[t.type].label}</td>
                    <td className="gtm-small">{triggerSummary(t).replace(`${TRIGGER_DEFS[t.type].label}: `, "").replace(TRIGGER_DEFS[t.type].label, "")}</td>
                    <td>{tags}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="gtm-empty">
          Ten kontener nie ma reguł.{" "}
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
            Utwórz regułę
          </button>
        </div>
      )}
    </section>
  );
}

function VariablesView({ container, onOpen, onNew, onBuiltIns }: { container: Container; onOpen: (v: Variable) => void; onNew: () => void; onBuiltIns: () => void }) {
  const [q, setQ] = useState("");
  const list = container.variables.filter((v) => v.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name, "pl"));
  return (
    <>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Zmienne wbudowane</h2>
          <button type="button" className="gtm-btn" onClick={onBuiltIns}>
            Skonfiguruj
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
        <ListHead title="Zmienne zdefiniowane przez użytkownika" onNew={onNew} q={q} setQ={setQ} />
        {list.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Nazwa</th>
                <th>Typ</th>
                <th>Wartość</th>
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
                  <td>{VARIABLE_DEFS[v.type].label}</td>
                  <td className="gtm-small" style={{ fontFamily: "var(--gtm-mono)", wordBreak: "break-all" }}>
                    {v.type === "dlv" ? v.dlvName : v.type === "constant" ? v.value : v.type === "url" ? `${v.urlComponent}${v.queryKey ? `: ${v.queryKey}` : ""}${v.urlSource ? ` (${v.urlSource})` : ""}` : `${v.input} → ${(v.rows ?? []).length} wierszy`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">
            Ten kontener nie ma zmiennych zdefiniowanych przez użytkownika.{" "}
            <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
              Utwórz zmienną
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function FoldersView({ container }: { container: Container }) {
  return (
    <section className="gtm-card">
      <div className="gtm-card__head">
        <h2>Foldery</h2>
        <button type="button" className="gtm-btn" disabled title="Foldery są poza symulatorem">
          Nowy folder
        </button>
      </div>
      <div className="gtm-card__body">
        <p className="gtm-muted" style={{ marginTop: 0 }}>
          Foldery porządkują tagi, reguły i zmienne (np. „Meta”, „GA4”). W symulatorze wszystko jest w folderze „Elementy bez przypisanego folderu”.
        </p>
        <strong>Elementy bez przypisanego folderu</strong>
        <ul>
          {container.tags.map((t) => (
            <li key={t.id}>Tag: {t.name}</li>
          ))}
          {container.triggers.map((t) => (
            <li key={t.id}>Reguła: {t.name}</li>
          ))}
          {container.variables.map((v) => (
            <li key={v.id}>Zmienna: {v.name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TemplatesView() {
  return (
    <>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Szablony tagów</h2>
          <button type="button" className="gtm-btn" disabled title="Galeria jest poza symulatorem">
            Wyszukaj w galerii
          </button>
        </div>
        <table className="gtm-table">
          <thead>
            <tr>
              <th>Nazwa</th>
              <th>Autor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Facebook Pixel</td>
              <td>facebookarchive (Galeria szablonów społeczności)</td>
            </tr>
            <tr>
              <td>TikTok Pixel</td>
              <td>TikTok (Galeria szablonów społeczności)</td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Szablony zmiennych</h2>
        </div>
        <div className="gtm-empty">Brak szablonów zmiennych.</div>
      </section>
    </>
  );
}

function VersionsView({ versions, grade, onReport }: { versions: OpenedGtm["versions"]; grade: Grade | null; onReport: () => void }) {
  return (
    <main className="gtm-main" style={{ maxWidth: 1100, margin: "0 auto" }}>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Wersje</h2>
          {grade && (
            <button type="button" className="gtm-btn" onClick={onReport}>
              Ocena ostatniej publikacji
            </button>
          )}
        </div>
        {versions.length ? (
          <table className="gtm-table">
            <thead>
              <tr>
                <th>Wersja</th>
                <th>Nazwa</th>
                <th>Opis</th>
                <th>Opublikowano</th>
              </tr>
            </thead>
            <tbody>
              {[...versions].reverse().map((v, i) => (
                <tr key={v.n}>
                  <td>
                    {v.n}
                    {i === 0 && <span className="gtm-badge gtm-badge--ok">Aktywna</span>}
                  </td>
                  <td>{v.name || <span className="gtm-muted">(bez nazwy)</span>}</td>
                  <td className="gtm-small">{v.description}</td>
                  <td className="gtm-small">{ago(v.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="gtm-empty">Nie ma jeszcze żadnej wersji. Kliknij „Prześlij”, żeby opublikować kontener.</div>
        )}
      </section>
    </main>
  );
}

function AdminView({ container, siteDomain }: { container: Container; siteDomain: string }) {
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
          <h2>Zainstaluj Menedżera tagów Google</h2>
        </div>
        <div className="gtm-card__body">
          <p>
            Wklej ten kod jak najwyżej w sekcji <code>&lt;head&gt;</code> każdej strony:
          </p>
          <pre className="gtm-code">{head}</pre>
          <p>
            Ten kod wklej zaraz po otwierającym tagu <code>&lt;body&gt;</code>:
          </p>
          <pre className="gtm-code">{body}</pre>
          <p className="gtm-muted gtm-small">W symulatorze kontener jest już zainstalowany na {siteDomain}. W prawdziwym sklepie robi to programista albo wtyczka (np. do WooCommerce, Shopera, Shopify).</p>
        </div>
      </section>
      <section className="gtm-card">
        <div className="gtm-card__head">
          <h2>Ustawienia kontenera</h2>
        </div>
        <div className="gtm-card__body">
          <table className="gtm-kv">
            <tbody>
              <tr>
                <th>Nazwa kontenera</th>
                <td>{container.name}</td>
              </tr>
              <tr>
                <th>Identyfikator kontenera</th>
                <td>{container.publicId}</td>
              </tr>
              <tr>
                <th>Platforma docelowa</th>
                <td>Sieć</td>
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
  return (
    <>
      <h1>Kreator adresów URL kampanii</h1>
      <p className="gtm-muted" style={{ marginTop: -8 }}>
        Uzupełnij pola, a kreator doda parametry UTM do adresu. Sprawdź każdy link w podglądzie: zakładka GA4 pokaże źródło, medium i kanał.
      </p>
      {tasks.map((t) => {
        const l = doc.utm.find((x) => x.id === t.id) ?? { id: t.id, url: "", source: "", medium: "", campaign: "", content: "", term: "" };
        const url = buildUtmUrl(l);
        const f = (key: keyof UtmLink, label: string, help: string, wide?: boolean) => (
          <div className={`gtm-field${wide ? " gtm-utm__url" : ""}`}>
            <label htmlFor={`${t.id}-${key}`}>{label}</label>
            <input id={`${t.id}-${key}`} className="gtm-input gtm-input--mono" value={l[key]} onChange={(e) => set(t.id, { [key]: e.target.value })} placeholder={help} />
          </div>
        );
        return (
          <section key={t.id} className="gtm-card">
            <div className="gtm-card__head">
              <h3>{t.label}</h3>
            </div>
            <div className="gtm-card__body">
              <p className="gtm-muted" style={{ marginTop: 0 }}>
                {t.context}
              </p>
              <div className="gtm-utm">
                {f("url", "Adres URL witryny *", "https://lumiswiece.pl/…", true)}
                {f("source", "Źródło kampanii (utm_source) *", "np. google, facebook")}
                {f("medium", "Medium kampanii (utm_medium) *", "np. cpc, referral")}
                {f("campaign", "Nazwa kampanii (utm_campaign) *", "np. promocja_wiosna")}
                {f("content", "Treść kampanii (utm_content)", "rozróżnia linki i kreacje")}
                {f("term", "Hasło kampanii (utm_term)", "")}
              </div>
              <div className="gtm-utm__result">
                <span className="gtm-small gtm-muted">Wygenerowany adres URL kampanii</span>
                <code>{url || "Uzupełnij adres witryny."}</code>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="gtm-btn gtm-btn--small" disabled={!url} onClick={() => navigator.clipboard?.writeText(url)}>
                    Kopiuj adres URL
                  </button>
                  <button type="button" className="gtm-btn gtm-btn--small" disabled={!url} onClick={() => onPreview(url)}>
                    Otwórz w podglądzie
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
  const issues = serverIssues ?? validateContainer(doc.container);
  const errors = utmOnly ? [] : issues.filter((i) => i.level === "error");
  const warnings = utmOnly ? [] : issues.filter((i) => i.level === "warning");
  return (
    <Modal
      title="Przesyłanie zmian"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" disabled={busy || errors.length > 0} onClick={() => onPublish({ name, description })}>
            {busy ? "Publikowanie…" : "Opublikuj"}
          </button>
        </>
      }
    >
      <label className="gtm-radio">
        <input type="radio" checked readOnly />
        <span>
          <strong>Opublikuj i utwórz wersję</strong>
          <br />
          <span className="gtm-small gtm-muted">Zmiany trafią na stronę ({`Wersja ${nextVersion}`}) i zostaną ocenione.</span>
        </span>
      </label>
      <div className="gtm-field">
        <label htmlFor="v-name">Nazwa wersji</label>
        <input id="v-name" className="gtm-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="np. Piksel Meta: lejek zakupowy" />
      </div>
      <div className="gtm-field">
        <label htmlFor="v-desc">Opis wersji</label>
        <textarea id="v-desc" className="gtm-textarea" style={{ minHeight: 70, fontFamily: "inherit" }} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Co i dlaczego zmieniono" />
      </div>
      {errors.length > 0 && (
        <>
          <div className="gtm-field__label" style={{ color: "var(--gtm-red)" }}>
            Popraw błędy przed publikacją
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
        Zmiany w obszarze roboczym ({changes.length})
      </div>
      {changes.length ? (
        <table className="gtm-table">
          <tbody>
            {changes.map((x, i) => (
              <tr key={i}>
                <td>{x.name}</td>
                <td>{x.kind}</td>
                <td>{x.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="gtm-muted">Brak zmian od ostatniej wersji.</p>
      )}
      {publishes > 0 && <p className="gtm-small gtm-muted">Każda kolejna publikacja obniża maksymalną liczbę punktów o 10% (najwyżej o 30%). Najpierw sprawdź wszystko w podglądzie.</p>}
    </Modal>
  );
}

function BriefModal({ opened, onClose }: { opened: OpenedGtm; onClose: () => void }) {
  const s = opened.scenario;
  return (
    <Modal title={`Brief: ${s.client.name}`} onClose={onClose} wide footer={<button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>Do pracy</button>}>
      <div className="gtm-brief">
        <p className="gtm-muted">{s.client.about}</p>
        {s.brief.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>Plan pomiaru</h3>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Zdarzenie</th>
                <th>Kiedy</th>
                <th>Parametry</th>
                <th>Dokąd</th>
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
                Kopiuj
              </button>
            </div>
          ))}
        </div>
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "16px 0 4px" }}>Wskazówki</h3>
        <ul className="gtm-tips">
          {s.brief.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

export function ReportModal({ grade, maxPoints, publishes, onClose }: { grade: Grade; maxPoints: number; publishes: number; onClose: () => void }) {
  return (
    <Modal title="Ocena opublikowanej wersji" onClose={onClose} wide footer={<button type="button" className="gtm-btn gtm-btn--primary" onClick={onClose}>Zamknij</button>}>
      <GradeView grade={grade} maxPoints={maxPoints} publishes={publishes} />
    </Modal>
  );
}

export function GradeView({ grade, maxPoints, publishes }: { grade: Grade; maxPoints: number; publishes?: number }) {
  return (
    <>
      <div className="gtm-score">
        <span className="gtm-score__pct">{grade.pct}%</span>
        <span>
          <strong>
            {grade.points} / {maxPoints} pkt
          </strong>
          <br />
          <span className="gtm-small gtm-muted">
            Ocena sprawdza, co tagi naprawdę wysłały na kilku ścieżkach po sklepie (różne produkty, zgoda i odmowa).
            {publishes && publishes > 1 ? ` Publikacja nr ${publishes}: punkty pomniejszone o ${Math.min(30, (publishes - 1) * 10)}%.` : ""}
          </span>
        </span>
      </div>
      {grade.items.map((i) => {
        const part = !i.ok && i.earned > 0;
        return (
          <div key={i.id} className="gtm-grade-item">
            <span className={i.ok ? "gtm-ok" : part ? "gtm-part" : "gtm-no"}>{i.ok ? "✓" : part ? "◐" : "✗"}</span>
            <div>
              <strong style={{ fontWeight: 500 }}>{i.label}</strong>
              <p>{i.why}</p>
              {i.fix && (
                <p>
                  <strong>Jak poprawić:</strong> {i.fix}
                </p>
              )}
            </div>
            <span className="gtm-small gtm-muted">
              {i.earned}/{i.max}
            </span>
          </div>
        );
      })}
    </>
  );
}
