"use client";

import { useMemo, useState } from "react";
import { Field, Modal, Sheet } from "@/components/gtm/ui";
import { upstreamOf } from "@/lib/auto/engine";
import { APPS, DAYS, ERROR_LABELS, MODULE_DEFS, MODULE_ORDER, OP_LABELS, SCHEDULE_LABELS, TRIGGER_ORDER, UNAVAILABLE_APPS, moduleTitle, type FieldDef } from "@/lib/auto/modules";
import type { Condition, ErrorHandler, Filter, Link, Module, ModuleType, ParamRow, ParamValue, Scenario, Schedule } from "@/lib/auto/model";
import { sheetById } from "@/lib/auto/world";
import { MapInput, ModuleIcon, useUid, type MapSource } from "./ui";

const rowsOf = (v: ParamValue | undefined): ParamRow[] => (Array.isArray(v) ? v : []);

export function sourcesFor(s: Scenario, id: number): MapSource[] {
  return upstreamOf(s, id).map((m) => ({ module: m, outputs: MODULE_DEFS[m.type].outputs(m) }));
}

/* ------------------------------------------------------------------ pola */

function RowsEditor({
  rows,
  onChange,
  nameLabel,
  valueLabel,
  addLabel,
  sources,
}: {
  rows: ParamRow[];
  onChange: (r: ParamRow[]) => void;
  nameLabel: string;
  valueLabel: string;
  addLabel: string;
  sources: MapSource[];
}) {
  const set = (i: number, patch: Partial<ParamRow>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <div className="auto-rows">
      {rows.map((r, i) => (
        <div key={i} className="auto-rows__row">
          <input className="gtm-input" value={r.name} placeholder={nameLabel} aria-label={nameLabel} maxLength={200} onChange={(e) => set(i, { name: e.target.value })} />
          <MapInput value={r.value} onChange={(v) => set(i, { value: v })} sources={sources} placeholder={valueLabel} ariaLabel={valueLabel} />
          <button type="button" className="gtm-icon-btn" aria-label="Usuń wiersz" onClick={() => onChange(rows.filter((_, k) => k !== i))}>
            🗑
          </button>
        </div>
      ))}
      <button type="button" className="gtm-btn gtm-btn--text" onClick={() => onChange([...rows, { name: "", value: "" }])}>
        + {addLabel}
      </button>
    </div>
  );
}

function SchemaEditor({ rows, onChange }: { rows: ParamRow[]; onChange: (r: ParamRow[]) => void }) {
  const set = (i: number, patch: Partial<ParamRow>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <div className="auto-rows">
      <div className="auto-rows__head auto-rows__row--schema">
        <span>Nazwa pola</span>
        <span>Typ</span>
        <span>Dozwolone wartości (po przecinku, opcjonalnie)</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div key={i} className="auto-rows__row auto-rows__row--schema">
          <input className="gtm-input" value={r.name} placeholder="np. kategoria" aria-label="Nazwa pola" maxLength={200} onChange={(e) => set(i, { name: e.target.value.replace(/[^\p{L}\p{N}_]/gu, "") })} />
          <select className="gtm-select" value={r.type ?? "text"} aria-label="Typ pola" onChange={(e) => set(i, { type: e.target.value })}>
            <option value="text">Tekst</option>
            <option value="boolean">Prawda/fałsz</option>
            <option value="number">Liczba</option>
          </select>
          <input
            className="gtm-input"
            value={r.values ?? ""}
            placeholder={r.type === "boolean" ? "—" : "np. tak, nie"}
            disabled={r.type === "boolean"}
            aria-label="Dozwolone wartości"
            maxLength={500}
            onChange={(e) => set(i, { values: e.target.value })}
          />
          <button type="button" className="gtm-icon-btn" aria-label="Usuń pole" onClick={() => onChange(rows.filter((_, k) => k !== i))}>
            🗑
          </button>
        </div>
      ))}
      <button type="button" className="gtm-btn gtm-btn--text" onClick={() => onChange([...rows, { name: "", value: "", type: "text", values: "" }])}>
        + Dodaj pole
      </button>
    </div>
  );
}

function FieldEditor({ f, m, scenario, onParam }: { f: FieldDef; m: Module; scenario: Scenario; onParam: (key: string, v: ParamValue) => void }) {
  const id = useUid();
  const sources = useMemo(() => sourcesFor(scenario, m.id), [scenario, m.id]);
  const v = m.params[f.key];
  switch (f.kind) {
    case "text":
    case "area":
      return (
        <Field label={f.label + ("required" in f && f.required ? " *" : "")} help={f.help} htmlFor={id}>
          <MapInput
            id={id}
            value={String(v ?? "")}
            onChange={(x) => onParam(f.key, x)}
            sources={sources}
            multiline={f.kind === "area"}
            rows={f.kind === "area" ? (f.rows ?? 4) : undefined}
            placeholder={f.placeholder}
          />
        </Field>
      );
    case "select":
      return (
        <Field label={f.label} help={f.help} htmlFor={id}>
          <select id={id} className="gtm-select" value={String(v ?? "")} onChange={(e) => onParam(f.key, e.target.value)}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      );
    case "number":
      return (
        <Field label={f.label} help={f.help} htmlFor={id}>
          <input
            id={id}
            className="gtm-input"
            type="number"
            min={f.min}
            max={f.max}
            step={f.step}
            value={Number(v ?? f.min)}
            onChange={(e) => onParam(f.key, Math.max(f.min, Math.min(f.max, Number(e.target.value) || 0)))}
            style={{ maxWidth: 160 }}
          />
        </Field>
      );
    case "rows":
      return (
        <Field label={f.label} help={f.help}>
          <RowsEditor rows={rowsOf(v)} onChange={(r) => onParam(f.key, r)} nameLabel={f.nameLabel} valueLabel={f.valueLabel} addLabel={f.addLabel} sources={sources} />
        </Field>
      );
    case "schema":
      return (
        <Field label={f.label} help={f.help}>
          <SchemaEditor rows={rowsOf(v)} onChange={(r) => onParam(f.key, r)} />
        </Field>
      );
    case "columns": {
      const sheet = sheetById(String(m.params[f.sheetKey] ?? ""));
      const rows = rowsOf(v);
      const valueOf = (h: string) => rows.find((r) => r.name === h)?.value ?? "";
      const setCol = (h: string, x: string) => onParam(f.key, [...rows.filter((r) => r.name !== h && sheet?.headers.includes(r.name)), { name: h, value: x }]);
      return (
        <Field label={f.label} help={f.help}>
          {!sheet && <p className="gtm-small gtm-muted">Najpierw wybierz arkusz.</p>}
          {sheet?.headers.map((h) => (
            <div key={h} className="auto-col">
              <span className="auto-col__name">{h}</span>
              <MapInput value={valueOf(h)} onChange={(x) => setCol(h, x)} sources={sources} ariaLabel={`Kolumna ${h}`} />
            </div>
          ))}
        </Field>
      );
    }
    case "source": {
      const up = upstreamOf(scenario, m.id);
      return (
        <Field label={f.label} help={f.help} htmlFor={id}>
          <select id={id} className="gtm-select" value={String(v ?? "")} onChange={(e) => onParam(f.key, e.target.value)}>
            <option value="">(wybierz)</option>
            {up.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.id}. {moduleTitle(u)}
              </option>
            ))}
          </select>
        </Field>
      );
    }
  }
}

/* ------------------------------------------------------------------ moduł */

export function ModuleEditor({
  module,
  scenario,
  onSave,
  onDelete,
  onInsertAfter,
  onClose,
}: {
  module: Module;
  scenario: Scenario;
  onSave: (m: Module) => void;
  onDelete: () => void;
  onInsertAfter: () => void;
  onClose: () => void;
}) {
  const [m, setM] = useState<Module>(module);
  const def = MODULE_DEFS[m.type];
  const app = APPS[def.app];
  const sources = useMemo(() => sourcesFor(scenario, m.id), [scenario, m.id]);
  const isTrigger = !!def.trigger;
  const canChangeAction = m.type === "gmail.draft" || m.type === "gmail.send" || m.type === "gemini.text" || m.type === "gemini.json";
  const sameApp = (Object.keys(MODULE_DEFS) as ModuleType[]).filter((t) => MODULE_DEFS[t].app === def.app && !MODULE_DEFS[t].trigger);
  return (
    <Sheet
      name={m.label ?? ""}
      onName={(v) => setM({ ...m, label: v })}
      onClose={onClose}
      onSave={() => onSave(m)}
      saveLabel="OK"
      narrow
      extra={
        !isTrigger ? (
          <button type="button" className="gtm-btn" onClick={onDelete} title="Usuń moduł (i jego połączenia)">
            Usuń
          </button>
        ) : null
      }
    >
      <div className="gtm-card">
        <div className="gtm-card__body">
          <div className="auto-mod-head">
            <ModuleIcon module={m} size={44} />
            <div>
              <div className="gtm-small gtm-muted">
                {m.id}. {app.label}
              </div>
              <strong>{def.label}</strong>
            </div>
          </div>
          <p className="gtm-small gtm-muted" style={{ marginTop: 8 }}>
            {def.description}
          </p>
          {canChangeAction && (
            <Field label="Akcja" htmlFor={`act-${m.id}`}>
              <select
                id={`act-${m.id}`}
                className="gtm-select"
                value={m.type}
                onChange={(e) => {
                  const t = e.target.value as ModuleType;
                  const defaults = MODULE_DEFS[t].defaults();
                  setM({ ...m, type: t, params: { ...defaults, ...Object.fromEntries(Object.entries(m.params).filter(([k]) => k in defaults)) } });
                }}
              >
                {sameApp.map((t) => (
                  <option key={t} value={t}>
                    {MODULE_DEFS[t].label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {def.fields.map((f) => (
            <FieldEditor key={f.key} f={f} m={m} scenario={scenario} onParam={(k, v) => setM((x) => ({ ...x, params: { ...x.params, [k]: v } }))} />
          ))}
          {def.fields.length === 0 && !isTrigger && <p className="gtm-small gtm-muted">Ten moduł nie ma ustawień. Filtry ustawiasz na połączeniach (ikona lejka).</p>}
        </div>
      </div>
      {!isTrigger && m.type !== "flow.router" && (
        <div className="gtm-card">
          <div className="gtm-card__head">
            <h3>Obsługa błędów</h3>
          </div>
          <div className="gtm-card__body">
            <Field label="Gdy moduł zwróci błąd" htmlFor={`err-${m.id}`} help="Np. limit zapytań do API (429) albo brak wymaganego pola.">
              <select id={`err-${m.id}`} className="gtm-select" value={m.onError} onChange={(e) => setM({ ...m, onError: e.target.value as ErrorHandler })}>
                {Object.entries(ERROR_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            {m.onError === "resume" && (
              <Field label="Wartości zastępcze (wyjście modułu przy błędzie)">
                <RowsEditor rows={m.fallback ?? []} onChange={(r) => setM({ ...m, fallback: r })} nameLabel="Pole" valueLabel="Wartość" addLabel="Dodaj wartość" sources={sources} />
              </Field>
            )}
          </div>
        </div>
      )}
      {!isTrigger && (
        <p>
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onInsertAfter}>
            + Wstaw moduł za tym modułem
          </button>
        </p>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ filtr */

const NO_RIGHT = new Set(["exists", "notExists", "isTrue", "isFalse"]);

export function FilterEditor({ link, scenario, onSave, onClose }: { link: Link; scenario: Scenario; onSave: (f: Filter | undefined) => void; onClose: () => void }) {
  const [label, setLabel] = useState(link.filter?.label ?? "");
  const [groups, setGroups] = useState<Condition[][]>(link.filter?.groups.length ? link.filter.groups : [[{ left: "", op: "equals", right: "" }]]);
  const sources = useMemo(() => sourcesFor(scenario, link.to), [scenario, link.to]);
  const from = scenario.modules.find((m) => m.id === link.from);
  const to = scenario.modules.find((m) => m.id === link.to);
  const setCond = (g: number, i: number, patch: Partial<Condition>) => setGroups(groups.map((gr, k) => (k === g ? gr.map((c, j) => (j === i ? { ...c, ...patch } : c)) : gr)));
  return (
    <Modal
      title="Filtr na połączeniu"
      onClose={onClose}
      wide
      footer={
        <>
          {link.filter && (
            <button type="button" className="gtm-btn" onClick={() => onSave(undefined)}>
              Usuń filtr
            </button>
          )}
          <span style={{ flex: 1 }} />
          <button type="button" className="gtm-btn" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={() => onSave({ label: label.trim(), groups: groups.map((g) => g.filter((c) => c.left.trim())).filter((g) => g.length) })}>
            OK
          </button>
        </>
      }
    >
      <p className="gtm-small gtm-muted" style={{ marginTop: 0 }}>
        Między {from ? `${from.id}. ${moduleTitle(from)}` : "?"} a {to ? `${to.id}. ${moduleTitle(to)}` : "?"}. Pakiet przechodzi dalej, gdy spełnia wszystkie warunki z którejś grupy („i” w grupie,
        „lub” między grupami).
      </p>
      <Field label="Nazwa filtra" htmlFor="flt-label">
        <input id="flt-label" className="gtm-input" maxLength={120} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="np. Pilne reklamacje" />
      </Field>
      {groups.map((g, gi) => (
        <div key={gi} className="auto-group">
          {gi > 0 && <div className="auto-group__or">LUB</div>}
          {g.map((c, ci) => (
            <div key={ci} className="auto-cond">
              {ci > 0 && <span className="auto-cond__and">I</span>}
              <MapInput value={c.left} onChange={(v) => setCond(gi, ci, { left: v })} sources={sources} placeholder="np. {{2.kategoria}}" ariaLabel="Wartość z modułu" max={500} />
              <select className="gtm-select" value={c.op} aria-label="Operator" onChange={(e) => setCond(gi, ci, { op: e.target.value as Condition["op"] })}>
                {Object.entries(OP_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              {!NO_RIGHT.has(c.op) ? (
                <MapInput value={c.right} onChange={(v) => setCond(gi, ci, { right: v })} sources={sources} placeholder="np. reklamacja" ariaLabel="Porównywana wartość" max={500} />
              ) : (
                <span />
              )}
              <button
                type="button"
                className="gtm-icon-btn"
                aria-label="Usuń warunek"
                onClick={() => setGroups(groups.map((gr, k) => (k === gi ? gr.filter((_, j) => j !== ci) : gr)).filter((gr) => gr.length))}
              >
                🗑
              </button>
            </div>
          ))}
          <button type="button" className="gtm-btn gtm-btn--text gtm-btn--small" onClick={() => setGroups(groups.map((gr, k) => (k === gi ? [...gr, { left: "", op: "equals", right: "" }] : gr)))}>
            + Warunek „i”
          </button>
        </div>
      ))}
      <button type="button" className="gtm-btn gtm-btn--small" onClick={() => setGroups([...groups, [{ left: "", op: "equals", right: "" }]])}>
        + Grupa „lub”
      </button>
    </Modal>
  );
}

/* ------------------------------------------------------------------ dodawanie modułu */

export function AddModule({ trigger, onPick, onClose }: { trigger?: boolean; onPick: (t: ModuleType) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const list = (trigger ? TRIGGER_ORDER : MODULE_ORDER).filter((t) => {
    const d = MODULE_DEFS[t];
    const text = `${APPS[d.app].label} ${d.label} ${d.description}`.toLowerCase();
    return !q.trim() || text.includes(q.trim().toLowerCase());
  });
  const unavailable = UNAVAILABLE_APPS.filter((a) => !q.trim() || a.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal title={trigger ? "Wybierz wyzwalacz" : "Dodaj moduł"} onClose={onClose} wide>
      <input className="gtm-input" placeholder="Szukaj aplikacji albo akcji…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus aria-label="Szukaj modułu" />
      <ul className="auto-addlist">
        {list.map((t) => {
          const d = MODULE_DEFS[t];
          return (
            <li key={t}>
              <button type="button" onClick={() => onPick(t)}>
                <ModuleIcon module={{ type: t }} size={36} />
                <span>
                  <strong>
                    {APPS[d.app].label} · {d.label}
                  </strong>
                  <small>{d.description}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!trigger && unavailable.length > 0 && (
        <>
          <h3 className="gtm-small gtm-muted" style={{ margin: "16px 0 6px", fontWeight: 500 }}>
            Poza symulatorem
          </h3>
          <ul className="auto-addlist auto-addlist--off">
            {unavailable.map((a) => (
              <li key={a}>
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ harmonogram */

export function ScheduleEditor({ schedule, onSave, onClose, instant }: { schedule: Schedule; onSave: (s: Schedule) => void; onClose: () => void; instant: boolean }) {
  const [s, setS] = useState<Schedule>(schedule);
  const options = instant ? (["instant"] as const) : (["once", "day", "week", "month"] as const);
  return (
    <Modal
      title="Planowanie"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="gtm-btn" onClick={onClose}>
            Anuluj
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={() => onSave(s)}>
            OK
          </button>
        </>
      }
    >
      <Field label="Uruchamiaj scenariusz" htmlFor="sch-every">
        <select id="sch-every" className="gtm-select" value={s.every} onChange={(e) => setS({ ...s, every: e.target.value as Schedule["every"] })}>
          {options.map((o) => (
            <option key={o} value={o}>
              {SCHEDULE_LABELS[o]}
            </option>
          ))}
        </select>
      </Field>
      {s.every === "week" && (
        <Field label="Dzień tygodnia" htmlFor="sch-day">
          <select id="sch-day" className="gtm-select" value={s.day} onChange={(e) => setS({ ...s, day: e.target.value })}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>
      )}
      {s.every !== "instant" && s.every !== "once" && (
        <Field label="Godzina" htmlFor="sch-time">
          <input id="sch-time" className="gtm-input" type="time" value={s.time} onChange={(e) => setS({ ...s, time: e.target.value })} style={{ maxWidth: 160 }} />
        </Field>
      )}
      {instant && <p className="gtm-small gtm-muted">Formularz uruchamia scenariusz od razu po każdej odpowiedzi.</p>}
    </Modal>
  );
}
