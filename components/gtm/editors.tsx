"use client";

import { useState } from "react";
import {
  BUILT_IN_LABELS,
  CONSENT_MODE_LABELS,
  FIRING_LABELS,
  OP_LABELS,
  OP_ORDER,
  TAG_DEFS,
  TAG_ORDER,
  TRIGGER_DEFS,
  TRIGGER_ORDER,
  TRIGGER_UNAVAILABLE,
  URL_COMPONENTS,
  VARIABLE_DEFS,
  VARIABLE_ORDER,
  VARIABLE_UNAVAILABLE,
  defaultParams,
  type FieldDef,
} from "@/lib/gtm/defs";
import {
  BUILT_INS,
  CONSENT_TYPES,
  allTriggers,
  isBuiltInTrigger,
  newId,
  type BuiltIn,
  type Condition,
  type ConsentType,
  type Container,
  type FiringOption,
  type ParamRow,
  type Tag,
  type TagType,
  type Trigger,
  type TriggerType,
  type UrlComponent,
  type Variable,
  type VariableType,
} from "@/lib/gtm/model";
import { gtx, type Vars } from "@/lib/gtm/i18n";
import { useGt } from "./i18n";
import { Field, Modal, Sheet, TagIcon, TriggerChip, TriggerIcon, VarIcon, VarInput, trigName, triggerTypeLabel } from "./ui";

/* ------------------------------------------------------------------ wiersze parametrów */

function RowsEditor({ rows, onChange, container, def }: { rows: ParamRow[]; onChange: (r: ParamRow[]) => void; container: Container; def: Extract<FieldDef, { kind: "rows" }> }) {
  const t = useGt();
  const listId = `sugg-${def.key}`;
  return (
    <div className="gtm-rows">
      {rows.length > 0 && (
        <div className="gtm-rows__head">
          <span>{t(def.nameLabel)}</span>
          <span>{t(def.valueLabel)}</span>
          <span />
        </div>
      )}
      {rows.map((r, i) => (
        <div className="gtm-rows__row" key={i}>
          <input
            className="gtm-input gtm-input--mono"
            value={r.name}
            list={def.suggestions ? listId : undefined}
            aria-label={t(def.nameLabel)}
            onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
          />
          <VarInput value={r.value} mono ariaLabel={t(def.valueLabel)} container={container} onChange={(v) => onChange(rows.map((x, j) => (j === i ? { ...x, value: v } : x)))} />
          <button type="button" className="gtm-icon-btn" aria-label={t("Usuń wiersz")} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            −
          </button>
        </div>
      ))}
      {def.suggestions && (
        <datalist id={listId}>
          {def.suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
      <div>
        <button type="button" className="gtm-btn gtm-btn--text" onClick={() => onChange([...rows, { name: "", value: "" }])}>
          + {t(def.addLabel)}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tag */

export function TagEditor({
  container,
  initial,
  onSave,
  onDelete,
  onClose,
  onAddTrigger,
}: {
  container: Container;
  initial: Tag | null;
  onSave: (t: Tag) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  onAddTrigger: (t: Trigger) => void;
}) {
  const t = useGt();
  const [tag, setTag] = useState<Tag | null>(initial);
  const [name, setName] = useState(initial?.name ?? t("Tag bez nazwy"));
  const [stage, setStage] = useState<"main" | "type" | "firing" | "blocking">(initial ? "main" : "type");
  const [newTrigger, setNewTrigger] = useState<"firing" | "blocking" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pickType = (type: TagType) => {
    setTag((prev) =>
      prev
        ? { ...prev, type, params: { ...defaultParams(type), ...Object.fromEntries(Object.entries(prev.params).filter(([k]) => TAG_DEFS[type].fields.some((f) => f.key === k))) } }
        : {
            id: newId("g", container.tags),
            name,
            type,
            params: defaultParams(type),
            firing: [],
            blocking: [],
            firingOption: "oncePerEvent",
            consent: { mode: "notSet", types: [] },
            paused: false,
          },
    );
    setStage("main");
  };

  const save = () => {
    if (!tag) {
      setError(t("Wybierz typ tagu."));
      return;
    }
    const n = name.trim();
    if (!n) return setError(t("Podaj nazwę tagu."));
    if (container.tags.some((x) => x.name === n && x.id !== tag.id)) return setError(t("Tag o tej nazwie już istnieje."));
    for (const f of TAG_DEFS[tag.type].fields) {
      const hidden = TAG_DEFS[tag.type].showIf?.[f.key];
      if (hidden && tag.params[hidden.key] !== hidden.equals) continue;
      if (f.kind === "text" && f.required && !String(tag.params[f.key] ?? "").trim()) return setError(t("Pole „{label}” jest wymagane.", { label: t(f.label) }));
    }
    onSave({ ...tag, name: n });
  };

  const setParam = (k: string, v: Tag["params"][string]) => setTag((prev) => (prev ? { ...prev, params: { ...prev.params, [k]: v } } : prev));
  const def = tag ? TAG_DEFS[tag.type] : null;
  const triggerOf = (id: string) => allTriggers(container).find((x) => x.id === id);

  return (
    <Sheet
      name={name}
      onName={setName}
      onClose={onClose}
      onSave={save}
      extra={
        initial && onDelete ? (
          <button type="button" className="gtm-btn gtm-btn--text gtm-btn--danger" onClick={() => confirm(t("Usunąć tag „{name}”?", { name: initial.name })) && onDelete(initial.id)}>
            {t("Usuń")}
          </button>
        ) : null
      }
    >
      {error && (
        <div className="gtm-msg gtm-msg--error" style={{ maxWidth: 820, margin: "0 auto 16px" }}>
          {error}
          <button type="button" onClick={() => setError(null)}>
            {t("OK")}
          </button>
        </div>
      )}
      <section className="gtm-box">
        <div className="gtm-box__title">{t("Konfiguracja tagu")}</div>
        {!tag || !def ? (
          <button type="button" className="gtm-box__pick" onClick={() => setStage("type")}>
            <span className="gtm-ticon">＋</span>
            <span>{t("Wybierz typ tagu, aby rozpocząć konfigurację…")}</span>
          </button>
        ) : (
          <div className="gtm-box__body">
            <button type="button" className="gtm-type-row" style={{ border: 0, background: "transparent", padding: "8px 0", textAlign: "left" }} onClick={() => setStage("type")}>
              <TagIcon type={tag.type} />
              <span>
                <strong>{t(def.label)}</strong>
                <br />
                <small className="gtm-muted">{t(def.vendor)}</small>
              </span>
            </button>
            {tag.type === "html" && <div className="gtm-msg">{t("Symulator nie wykonuje własnego kodu. Do zadań użyj gotowych typów tagów.")}</div>}
            {def.fields.map((f) => {
              const cond = def.showIf?.[f.key];
              if (cond && tag.params[cond.key] !== cond.equals) return null;
              const id = `f-${f.key}`;
              if (f.kind === "text")
                return (
                  <Field key={f.key} label={t(f.label)} help={f.help ? t(f.help) : undefined} htmlFor={id}>
                    <VarInput id={id} value={String(tag.params[f.key] ?? "")} onChange={(v) => setParam(f.key, v)} container={container} placeholder={f.placeholder && t(f.placeholder)} mono />
                  </Field>
                );
              if (f.kind === "select")
                return (
                  <Field key={f.key} label={t(f.label)} help={f.help ? t(f.help) : undefined} htmlFor={id}>
                    <select id={id} className="gtm-select" style={{ maxWidth: 560 }} value={String(tag.params[f.key] ?? "")} onChange={(e) => setParam(f.key, e.target.value)}>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {t(o.label)}
                        </option>
                      ))}
                    </select>
                  </Field>
                );
              if (f.kind === "rows")
                return (
                  <Field key={f.key} label={t(f.label)} help={f.help ? t(f.help) : undefined}>
                    <RowsEditor rows={Array.isArray(tag.params[f.key]) ? (tag.params[f.key] as ParamRow[]) : []} onChange={(r) => setParam(f.key, r)} container={container} def={f} />
                  </Field>
                );
              if (f.kind === "checkbox")
                return (
                  <label key={f.key} className="gtm-radio">
                    <input type="checkbox" checked={tag.params[f.key] === true} onChange={(e) => setParam(f.key, e.target.checked)} />
                    <span>
                      {t(f.label)}
                      {f.help && <span className="gtm-field__help">{t(f.help)}</span>}
                    </span>
                  </label>
                );
              return (
                <Field key={f.key} label={t(f.label)} help={f.help ? t(f.help) : undefined} htmlFor={id}>
                  <textarea id={id} className="gtm-textarea" value={String(tag.params[f.key] ?? "")} onChange={(e) => setParam(f.key, e.target.value)} />
                </Field>
              );
            })}
            <details className="gtm-details">
              <summary>{t("Ustawienia zaawansowane")}</summary>
              <Field label={t("Opcje uruchamiania tagu")} htmlFor="firing-opt">
                <select id="firing-opt" className="gtm-select" style={{ maxWidth: 320 }} value={tag.firingOption} onChange={(e) => setTag({ ...tag, firingOption: e.target.value as FiringOption })}>
                  {(Object.keys(FIRING_LABELS) as FiringOption[]).map((k) => (
                    <option key={k} value={k}>
                      {t(FIRING_LABELS[k])}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="gtm-field">
                <div className="gtm-field__label">{t("Ustawienia dotyczące wyrażania zgody")}</div>
                {def.builtInConsent.length > 0 && (
                  <div className="gtm-field__help" style={{ marginBottom: 6 }}>
                    {t("Wbudowane mechanizmy sprawdzania zgody: {list}. Bez zgody tag wyśle tylko sygnał bez plików cookie.", { list: def.builtInConsent.join(", ") })}
                  </div>
                )}
                {def.builtInConsent.length === 0 && (
                  <div className="gtm-field__help" style={{ marginBottom: 6 }}>
                    {t("Ten szablon nie ma wbudowanych mechanizmów sprawdzania zgody.")}
                  </div>
                )}
                {(Object.keys(CONSENT_MODE_LABELS) as (keyof typeof CONSENT_MODE_LABELS)[]).map((m) => (
                  <label key={m} className="gtm-radio">
                    <input type="radio" name="consent-mode" checked={tag.consent.mode === m} onChange={() => setTag({ ...tag, consent: { mode: m, types: m === "require" ? (tag.consent.types.length ? tag.consent.types : ["ad_storage"]) : [] } })} />
                    <span>{t(CONSENT_MODE_LABELS[m])}</span>
                  </label>
                ))}
                {tag.consent.mode === "require" && (
                  <div style={{ paddingLeft: 26 }}>
                    {CONSENT_TYPES.map((c) => (
                      <label key={c} className="gtm-radio">
                        <input
                          type="checkbox"
                          checked={tag.consent.types.includes(c)}
                          onChange={(e) =>
                            setTag({ ...tag, consent: { ...tag.consent, types: e.target.checked ? [...tag.consent.types, c] : tag.consent.types.filter((x) => x !== c) as ConsentType[] } })
                          }
                        />
                        <code>{c}</code>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <label className="gtm-radio">
                <input type="checkbox" checked={tag.paused} onChange={(e) => setTag({ ...tag, paused: e.target.checked })} />
                <span>{t("Wstrzymaj tag (nie uruchomi się, dopóki go nie wznowisz)")}</span>
              </label>
            </details>
          </div>
        )}
      </section>

      <section className="gtm-box">
        <div className="gtm-box__title">{t("Reguły")}</div>
        {!tag || (!tag.firing.length && !tag.blocking.length) ? (
          <button type="button" className="gtm-box__pick" onClick={() => (tag ? setStage("firing") : setStage("type"))}>
            <span className="gtm-ticon">＋</span>
            <span>{t("Wybierz regułę, by uruchomić ten tag…")}</span>
          </button>
        ) : (
          <div className="gtm-box__body">
            <div className="gtm-field__label">{t("Reguły uruchamiające")}</div>
            <div className="gtm-trigger-list">
              {tag.firing.map((id) => {
                const tr = triggerOf(id);
                return (
                  <div className="gtm-trigger-item" key={id}>
                    {tr ? <TriggerIcon type={tr.type} size={28} /> : null}
                    <div>
                      <strong>{tr ? trigName(tr.name, t) : t("(usunięta reguła)")}</strong>
                      <small>{tr ? t(triggerTypeLabel(tr.type)) : ""}</small>
                    </div>
                    <button type="button" className="gtm-icon-btn" aria-label={t("Usuń regułę z tagu")} onClick={() => setTag({ ...tag, firing: tag.firing.filter((x) => x !== id) })}>
                      −
                    </button>
                  </div>
                );
              })}
            </div>
            <button type="button" className="gtm-btn gtm-btn--text" onClick={() => setStage("firing")}>
              + {t("Dodaj regułę")}
            </button>
            {tag.blocking.length > 0 && (
              <>
                <div className="gtm-field__label" style={{ marginTop: 12 }}>
                  {t("Wyjątki")}
                </div>
                <div className="gtm-trigger-list">
                  {tag.blocking.map((id) => {
                    const tr = triggerOf(id);
                    return (
                      <div className="gtm-trigger-item" key={id}>
                        <span className="gtm-ticon" style={{ background: "var(--gtm-red)", borderRadius: "50%", width: 28, height: 28 }}>
                          ⊘
                        </span>
                        <div>
                          <strong>{tr ? trigName(tr.name, t) : t("(usunięta reguła)")}</strong>
                          <small>{tr ? t(triggerTypeLabel(tr.type)) : ""}</small>
                        </div>
                        <button type="button" className="gtm-icon-btn" aria-label={t("Usuń wyjątek")} onClick={() => setTag({ ...tag, blocking: tag.blocking.filter((x) => x !== id) })}>
                          −
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
            <button type="button" className="gtm-btn gtm-btn--text" onClick={() => setStage("blocking")}>
              + {t("Dodaj wyjątek")}
            </button>
          </div>
        )}
      </section>

      {stage === "type" && <TagTypePicker onPick={pickType} onClose={() => (tag ? setStage("main") : onClose())} />}
      {(stage === "firing" || stage === "blocking") && tag && (
        <TriggerPicker
          container={container}
          title={stage === "firing" ? t("Wybierz regułę") : t("Wybierz wyjątek")}
          exclude={stage === "firing" ? tag.firing : tag.blocking}
          onPick={(id) => {
            setTag(stage === "firing" ? { ...tag, firing: [...tag.firing, id] } : { ...tag, blocking: [...tag.blocking, id] });
            setStage("main");
          }}
          onNew={() => setNewTrigger(stage)}
          onClose={() => setStage("main")}
        />
      )}
      {newTrigger && tag && (
        <TriggerEditor
          container={container}
          initial={null}
          onClose={() => setNewTrigger(null)}
          onSave={(nt) => {
            onAddTrigger(nt);
            setTag(newTrigger === "firing" ? { ...tag, firing: [...tag.firing, nt.id] } : { ...tag, blocking: [...tag.blocking, nt.id] });
            setNewTrigger(null);
            setStage("main");
          }}
        />
      )}
    </Sheet>
  );
}

function TagTypePicker({ onPick, onClose }: { onPick: (t: TagType) => void; onClose: () => void }) {
  const t = useGt();
  const groups: { label: string; types: TagType[] }[] = [
    { label: t("Polecane i Google"), types: TAG_ORDER.filter((x) => TAG_DEFS[x].group === "google") },
    { label: t("Galeria szablonów społeczności"), types: TAG_ORDER.filter((x) => TAG_DEFS[x].group === "gallery") },
    { label: t("Niestandardowe"), types: TAG_ORDER.filter((x) => TAG_DEFS[x].group === "custom") },
  ];
  return (
    <Sheet title={t("Wybierz typ tagu")} onClose={onClose} narrow>
      <ul className="gtm-picker gtm-card">
        {groups.map((g) => (
          <li key={g.label}>
            <div className="gtm-picker__group">{g.label}</div>
            <ul className="gtm-picker">
              {g.types.map((x) => (
                <li key={x}>
                  <button type="button" onClick={() => onPick(x)}>
                    <TagIcon type={x} />
                    <span>
                      <strong>{t(TAG_DEFS[x].label)}</strong>
                      <small>{t(TAG_DEFS[x].description)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="gtm-small gtm-muted">{t("Inne szablony z galerii (np. LinkedIn, Pinterest, Hotjar) są poza symulatorem.")}</p>
    </Sheet>
  );
}

export function TriggerPicker({
  container,
  title,
  exclude,
  onPick,
  onNew,
  onClose,
}: {
  container: Container;
  title: string;
  exclude: string[];
  onPick: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  const t = useGt();
  const [q, setQ] = useState("");
  const list = allTriggers(container).filter((x) => !exclude.includes(x.id) && x.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Sheet
      title={title}
      onClose={onClose}
      narrow
      extra={
        <button type="button" className="gtm-btn gtm-btn--primary" onClick={onNew} aria-label={t("Nowa reguła")}>
          ＋
        </button>
      }
    >
      <div className="gtm-card">
        <div className="gtm-card__head">
          <input className="gtm-search" placeholder={t("Szukaj")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ul className="gtm-picker">
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => onPick(x.id)}>
                <TriggerIcon type={x.type} />
                <span>
                  <strong>
                    {trigName(x.name, t)}
                    {isBuiltInTrigger(x.id) && <span className="gtm-badge">{t("wbudowana")}</span>}
                  </strong>
                  <small>{triggerSummary(x, t)}</small>
                </span>
              </button>
            </li>
          ))}
          {!list.length && (
            <li className="gtm-empty">
              {t("Brak reguł.")}{" "}
              <button type="button" className="gtm-btn gtm-btn--text" onClick={onNew}>
                {t("Utwórz nową")}
              </button>
            </li>
          )}
        </ul>
      </div>
    </Sheet>
  );
}

/** Opis reguły do list. `t` z useGt(); bez niego (domyślnie) tekst po polsku. */
export function triggerSummary(tr: Trigger, t: (pl: string, vars?: Vars) => string = (pl, vars) => gtx("pl", pl, vars)): string {
  const def = TRIGGER_DEFS[tr.type];
  const label = t(def.label);
  if (tr.type === "customEvent") return `${label}: ${tr.eventName || "?"}${tr.eventRegex ? " (RegEx)" : ""}`;
  if (tr.type === "scrollDepth") return `${label}: ${(tr.scrollPercents ?? []).join(", ")}%`;
  if (tr.type === "group") return `${label}: ${t("{n} reguł", { n: (tr.groupIds ?? []).length })}`;
  if (tr.fireOn === "all" || def.allLabel === null) return label;
  return `${label}: ${tr.conditions.map((c) => `${c.variable} ${t(OP_LABELS[c.op])} ${c.value}`).join(` ${t("i")} `)}`;
}

/* ------------------------------------------------------------------ reguła */

export function TriggerEditor({
  container,
  initial,
  onSave,
  onDelete,
  onClose,
}: {
  container: Container;
  initial: Trigger | null;
  onSave: (t: Trigger) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}) {
  const t = useGt();
  const [trig, setT] = useState<Trigger | null>(initial);
  const [name, setName] = useState(initial?.name ?? t("Reguła bez nazwy"));
  const [picking, setPicking] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [scrollText, setScrollText] = useState((initial?.scrollPercents ?? [25, 50, 75, 90]).join(", "));

  const vars = [...container.variables.map((v) => v.name), ...container.builtIns];
  const usedBy = initial ? container.tags.filter((x) => x.firing.includes(initial.id) || x.blocking.includes(initial.id)) : [];

  const pickType = (type: TriggerType) => {
    setT((prev) => ({
      id: prev?.id ?? newId("t", container.triggers),
      name,
      type,
      fireOn: prev?.fireOn ?? "all",
      conditions: prev?.conditions ?? [],
      eventName: prev?.eventName ?? "",
      eventRegex: prev?.eventRegex ?? false,
      scrollPercents: prev?.scrollPercents ?? [25, 50, 75, 90],
      groupIds: prev?.groupIds ?? [],
    }));
    setPicking(false);
  };

  const save = () => {
    if (!trig) return setError(t("Wybierz typ reguły."));
    const n = name.trim();
    if (!n) return setError(t("Podaj nazwę reguły."));
    if (container.triggers.some((x) => x.name === n && x.id !== trig.id)) return setError(t("Reguła o tej nazwie już istnieje."));
    if (trig.type === "customEvent" && !(trig.eventName ?? "").trim()) return setError(t("Podaj nazwę zdarzenia."));
    let percents = trig.scrollPercents;
    if (trig.type === "scrollDepth") {
      percents = scrollText
        .split(/[,;\s]+/)
        .map((x) => Number(x))
        .filter((x) => Number.isFinite(x) && x > 0 && x <= 100);
      if (!percents.length) return setError(t("Podaj progi przewijania w procentach, np. 25, 50, 75, 90."));
    }
    if (trig.type === "group" && !(trig.groupIds ?? []).length) return setError(t("Wybierz reguły do grupy."));
    if (trig.fireOn === "some" && !trig.conditions.length) return setError(t("Dodaj warunek albo wybierz „Wszystkie…”."));
    if (trig.fireOn === "some" && trig.conditions.some((c) => !c.variable)) return setError(t("Wybierz zmienną w każdym warunku."));
    onSave({ ...trig, name: n, scrollPercents: percents });
  };

  const def = trig ? TRIGGER_DEFS[trig.type] : null;
  const setCond = (i: number, c: Partial<Condition>) => trig && setT({ ...trig, conditions: trig.conditions.map((x, j) => (j === i ? { ...x, ...c } : x)) });

  return (
    <Sheet
      name={name}
      onName={setName}
      onClose={onClose}
      onSave={save}
      extra={
        initial && onDelete ? (
          <button
            type="button"
            className="gtm-btn gtm-btn--text gtm-btn--danger"
            onClick={() =>
              confirm(
                usedBy.length
                  ? t("Regułę „{name}” używają tagi: {tags}. Usunąć mimo to?", { name: initial.name, tags: usedBy.map((x) => x.name).join(", ") })
                  : t("Usunąć regułę „{name}”?", { name: initial.name }),
              ) && onDelete(initial.id)
            }
          >
            {t("Usuń")}
          </button>
        ) : null
      }
    >
      {error && (
        <div className="gtm-msg gtm-msg--error" style={{ maxWidth: 820, margin: "0 auto 16px" }}>
          {error}
          <button type="button" onClick={() => setError(null)}>
            {t("OK")}
          </button>
        </div>
      )}
      <section className="gtm-box">
        <div className="gtm-box__title">{t("Konfiguracja reguły")}</div>
        {!trig || !def ? (
          <button type="button" className="gtm-box__pick" onClick={() => setPicking(true)}>
            <span className="gtm-ticon">＋</span>
            <span>{t("Wybierz typ reguły, aby rozpocząć konfigurację…")}</span>
          </button>
        ) : (
          <div className="gtm-box__body">
            <button type="button" className="gtm-type-row" style={{ border: 0, background: "transparent", padding: "8px 0", textAlign: "left" }} onClick={() => setPicking(true)}>
              <TriggerIcon type={trig.type} />
              <span>
                <strong>{t(def.label)}</strong>
                <br />
                <small className="gtm-muted">{t(def.description)}</small>
              </span>
            </button>

            {trig.type === "customEvent" && (
              <>
                <Field label={t("Nazwa zdarzenia")} htmlFor="ev-name">
                  <input id="ev-name" className="gtm-input gtm-input--mono" style={{ maxWidth: 560 }} value={trig.eventName ?? ""} onChange={(e) => setT({ ...trig, eventName: e.target.value })} placeholder={t("np. purchase")} />
                </Field>
                <label className="gtm-radio">
                  <input type="checkbox" checked={!!trig.eventRegex} onChange={(e) => setT({ ...trig, eventRegex: e.target.checked })} />
                  <span>{t("Użyj dopasowania wyrażeń regularnych")}</span>
                </label>
              </>
            )}

            {trig.type === "scrollDepth" && (
              <Field label={t("Głębokość przewijania w pionie: procenty")} help={t("Oddziel przecinkami, np. 25, 50, 75, 90.")} htmlFor="scroll">
                <input id="scroll" className="gtm-input" style={{ maxWidth: 320 }} value={scrollText} onChange={(e) => setScrollText(e.target.value)} />
              </Field>
            )}

            {trig.type === "group" && (
              <div className="gtm-field">
                <div className="gtm-field__label">{t("Reguły w grupie (każda musi zajść co najmniej raz na stronie)")}</div>
                {allTriggers(container)
                  .filter((x) => x.id !== trig.id && x.type !== "group")
                  .map((x) => (
                    <label key={x.id} className="gtm-radio">
                      <input
                        type="checkbox"
                        checked={(trig.groupIds ?? []).includes(x.id)}
                        onChange={(e) => setT({ ...trig, groupIds: e.target.checked ? [...(trig.groupIds ?? []), x.id] : (trig.groupIds ?? []).filter((y) => y !== x.id) })}
                      />
                      <TriggerChip type={x.type} name={x.name} />
                    </label>
                  ))}
              </div>
            )}

            {def.allLabel !== null && (
              <div className="gtm-field">
                <div className="gtm-field__label">{t("Ta reguła uruchamia się przy")}</div>
                <label className="gtm-radio">
                  <input type="radio" name="fire-on" checked={trig.fireOn === "all"} onChange={() => setT({ ...trig, fireOn: "all" })} />
                  <span>{t(def.allLabel)}</span>
                </label>
                <label className="gtm-radio">
                  <input type="radio" name="fire-on" checked={trig.fireOn === "some"} onChange={() => setT({ ...trig, fireOn: "some", conditions: trig.conditions.length ? trig.conditions : [{ variable: vars.includes("Page Path") ? "Page Path" : (vars[0] ?? ""), op: "equals", value: "" }] })} />
                  <span>{def.someLabel ? t(def.someLabel) : null}</span>
                </label>
                {trig.fireOn === "some" && (
                  <div style={{ marginTop: 8 }}>
                    <div className="gtm-field__help">{t("Uruchom tę regułę, gdy nastąpi zdarzenie i wszystkie te warunki zostaną spełnione")}</div>
                    {trig.conditions.map((c, i) => (
                      <div className="gtm-cond" key={i}>
                        <select className="gtm-select" value={c.variable} aria-label={t("Zmienna")} onChange={(e) => setCond(i, { variable: e.target.value })}>
                          {!vars.includes(c.variable) && <option value={c.variable}>{c.variable || t("Wybierz zmienną…")}</option>}
                          {vars.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <select className="gtm-select" value={c.op} aria-label={t("Operator")} onChange={(e) => setCond(i, { op: e.target.value as Condition["op"] })}>
                          {OP_ORDER.map((o) => (
                            <option key={o} value={o}>
                              {t(OP_LABELS[o])}
                            </option>
                          ))}
                        </select>
                        <input className="gtm-input gtm-input--mono" value={c.value} aria-label={t("Wartość")} onChange={(e) => setCond(i, { value: e.target.value })} />
                        <button type="button" className="gtm-icon-btn" aria-label={t("Usuń warunek")} onClick={() => setT({ ...trig, conditions: trig.conditions.filter((_, j) => j !== i) })}>
                          −
                        </button>
                      </div>
                    ))}
                    <button type="button" className="gtm-btn gtm-btn--text" onClick={() => setT({ ...trig, conditions: [...trig.conditions, { variable: vars[0] ?? "", op: "equals", value: "" }] })}>
                      + {t("Dodaj warunek")}
                    </button>
                    <div className="gtm-field__help">{t("Brakuje zmiennej (np. Click ID, Form ID)? Włącz ją w Zmienne → Zmienne wbudowane → Skonfiguruj.")}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
      {usedBy.length > 0 && (
        <section className="gtm-box">
          <div className="gtm-box__title">{t("Odwołania do tej reguły")}</div>
          <div className="gtm-box__body">
            {usedBy.map((x) => (
              <div key={x.id} className="gtm-type-row">
                <TagIcon type={x.type} size={24} /> {x.name}
                {x.blocking.includes(trig?.id ?? "") && <span className="gtm-badge gtm-badge--err">{t("wyjątek")}</span>}
              </div>
            ))}
          </div>
        </section>
      )}
      {picking && (
        <Sheet title={t("Wybierz typ reguły")} onClose={() => (trig ? setPicking(false) : onClose())} narrow>
          <div className="gtm-card">
            {(["Wyświetlenie strony", "Kliknięcie", "Interakcja użytkownika", "Inne"] as const).map((g) => (
              <div key={g}>
                <div className="gtm-picker__group">{t(g)}</div>
                <ul className="gtm-picker">
                  {TRIGGER_ORDER.filter((x) => TRIGGER_DEFS[x].group === g).map((x) => (
                    <li key={x}>
                      <button type="button" onClick={() => pickType(x)}>
                        <TriggerIcon type={x} />
                        <span>
                          <strong>{t(TRIGGER_DEFS[x].label)}</strong>
                          <small>{t(TRIGGER_DEFS[x].description)}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="gtm-picker__group">{t("Poza symulatorem")}</div>
            <ul className="gtm-picker">
              {TRIGGER_UNAVAILABLE.map((x) => (
                <li key={x} className="gtm-picker__off">
                  <button type="button" disabled title={t("Ten typ reguły nie jest dostępny w symulatorze")}>
                    <span className="gtm-ticon" style={{ background: "var(--gtm-line)", borderRadius: "50%" }}>
                      ·
                    </span>
                    <span>
                      <strong>{t(x)}</strong>
                      <small>{t("Niedostępne w symulatorze")}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Sheet>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ zmienna */

export function VariableEditor({
  container,
  initial,
  onSave,
  onDelete,
  onClose,
}: {
  container: Container;
  initial: Variable | null;
  onSave: (v: Variable) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}) {
  const t = useGt();
  const [v, setV] = useState<Variable | null>(initial);
  const [name, setName] = useState(initial?.name ?? t("Zmienna bez nazwy"));
  const [picking, setPicking] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [withDefault, setWithDefault] = useState(!!(initial?.defaultValue || initial?.lookupDefault));

  const pickType = (type: VariableType) => {
    setV((prev) => ({
      id: prev?.id ?? newId("v", container.variables),
      name,
      type,
      dlvName: prev?.dlvName ?? "",
      dlvVersion: 2,
      value: prev?.value ?? "",
      urlComponent: prev?.urlComponent ?? "full",
      queryKey: prev?.queryKey ?? "",
      urlSource: prev?.urlSource ?? "",
      input: prev?.input ?? "",
      rows: prev?.rows ?? [],
      lookupDefault: prev?.lookupDefault ?? "",
      defaultValue: prev?.defaultValue ?? "",
    }));
    setPicking(false);
  };

  const save = () => {
    if (!v) return setError(t("Wybierz typ zmiennej."));
    const n = name.trim();
    if (!n) return setError(t("Podaj nazwę zmiennej."));
    if (/[{}]/.test(n)) return setError(t("Nazwa nie może zawierać nawiasów klamrowych."));
    if (container.variables.some((x) => x.name === n && x.id !== v.id) || (container.builtIns as string[]).includes(n) || BUILT_INS.some((g) => (g.names as string[]).includes(n)))
      return setError(t("Ta nazwa jest już zajęta (także przez zmienne wbudowane)."));
    if (v.type === "dlv" && !(v.dlvName ?? "").trim()) return setError(t("Podaj nazwę zmiennej warstwy danych, np. ecommerce.value."));
    if (v.type === "lookup" && !(v.input ?? "").trim()) return setError(t("Wybierz zmienną wejściową."));
    const clean: Variable = { ...v, name: n };
    if (!withDefault) {
      clean.defaultValue = "";
      clean.lookupDefault = "";
    }
    onSave(clean);
  };

  const usedBy = initial
    ? container.tags.filter((x) => JSON.stringify(x.params).includes(`{{${initial.name}}}`)).map((x) => x.name).concat(container.triggers.filter((x) => x.conditions.some((c) => c.variable === initial.name)).map((x) => x.name))
    : [];

  return (
    <Sheet
      name={name}
      onName={setName}
      onClose={onClose}
      onSave={save}
      extra={
        initial && onDelete ? (
          <button
            type="button"
            className="gtm-btn gtm-btn--text gtm-btn--danger"
            onClick={() =>
              confirm(usedBy.length ? t("Zmiennej używają: {list}. Usunąć mimo to?", { list: usedBy.join(", ") }) : t("Usunąć zmienną „{name}”?", { name: initial.name })) && onDelete(initial.id)
            }
          >
            {t("Usuń")}
          </button>
        ) : null
      }
    >
      {error && (
        <div className="gtm-msg gtm-msg--error" style={{ maxWidth: 820, margin: "0 auto 16px" }}>
          {error}
          <button type="button" onClick={() => setError(null)}>
            {t("OK")}
          </button>
        </div>
      )}
      <section className="gtm-box">
        <div className="gtm-box__title">{t("Konfiguracja zmiennej")}</div>
        {!v ? (
          <button type="button" className="gtm-box__pick" onClick={() => setPicking(true)}>
            <span className="gtm-ticon">＋</span>
            <span>{t("Wybierz typ zmiennej, aby rozpocząć konfigurację…")}</span>
          </button>
        ) : (
          <div className="gtm-box__body">
            <button type="button" className="gtm-type-row" style={{ border: 0, background: "transparent", padding: "8px 0", textAlign: "left" }} onClick={() => setPicking(true)}>
              <VarIcon type={v.type} size={32} />
              <span>
                <strong>{t(VARIABLE_DEFS[v.type].label)}</strong>
                <br />
                <small className="gtm-muted">{t(VARIABLE_DEFS[v.type].description)}</small>
              </span>
            </button>
            {v.type === "dlv" && (
              <>
                <Field label={t("Nazwa zmiennej warstwy danych")} help={t("Ścieżka z kropkami, np. ecommerce.value albo ecommerce.items.0.item_id.")} htmlFor="dlv">
                  <input id="dlv" className="gtm-input gtm-input--mono" style={{ maxWidth: 560 }} value={v.dlvName ?? ""} onChange={(e) => setV({ ...v, dlvName: e.target.value })} />
                </Field>
                <div className="gtm-field">
                  <div className="gtm-field__label">{t("Wersja warstwy danych")}</div>
                  <label className="gtm-radio">
                    <input type="radio" name="dlv-ver" checked={v.dlvVersion !== 1} onChange={() => setV({ ...v, dlvVersion: 2 })} />
                    <span>{t("Wersja 2 (obsługuje kropki w nazwie)")}</span>
                  </label>
                  <label className="gtm-radio">
                    <input type="radio" name="dlv-ver" checked={v.dlvVersion === 1} onChange={() => setV({ ...v, dlvVersion: 1 })} />
                    <span>{t("Wersja 1")}</span>
                  </label>
                </div>
                <label className="gtm-radio">
                  <input type="checkbox" checked={withDefault} onChange={(e) => setWithDefault(e.target.checked)} />
                  <span>{t("Ustaw wartość domyślną")}</span>
                </label>
                {withDefault && <input className="gtm-input" style={{ maxWidth: 320, marginLeft: 26 }} value={v.defaultValue ?? ""} onChange={(e) => setV({ ...v, defaultValue: e.target.value })} aria-label={t("Wartość domyślna")} />}
              </>
            )}
            {v.type === "constant" && (
              <Field label={t("Wartość")} htmlFor="const">
                <input id="const" className="gtm-input gtm-input--mono" style={{ maxWidth: 560 }} value={v.value ?? ""} onChange={(e) => setV({ ...v, value: e.target.value })} />
              </Field>
            )}
            {v.type === "url" && (
              <>
                <Field label={t("Typ komponentu")} htmlFor="urlc">
                  <select id="urlc" className="gtm-select" style={{ maxWidth: 320 }} value={v.urlComponent ?? "full"} onChange={(e) => setV({ ...v, urlComponent: e.target.value as UrlComponent })}>
                    {URL_COMPONENTS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {t(c.label)}
                      </option>
                    ))}
                  </select>
                </Field>
                {v.urlComponent === "query" && (
                  <Field label={t("Klucz zapytania")} help={t("Np. utm_source. Puste = całe zapytanie.")} htmlFor="qk">
                    <input id="qk" className="gtm-input gtm-input--mono" style={{ maxWidth: 320 }} value={v.queryKey ?? ""} onChange={(e) => setV({ ...v, queryKey: e.target.value })} />
                  </Field>
                )}
                <details className="gtm-details" open={!!v.urlSource}>
                  <summary>{t("Więcej ustawień")}</summary>
                  <Field label={t("Źródło URL")} help={t("Domyślnie adres bieżącej strony (Page URL). Możesz wskazać np. {{Click URL}}.")} htmlFor="usrc">
                    <VarInput id="usrc" value={v.urlSource ?? ""} onChange={(x) => setV({ ...v, urlSource: x })} container={container} placeholder="{{Page URL}}" mono />
                  </Field>
                </details>
              </>
            )}
            {v.type === "lookup" && (
              <>
                <Field label={t("Zmienna wejściowa")} htmlFor="lin">
                  <VarInput id="lin" value={v.input ?? ""} onChange={(x) => setV({ ...v, input: x })} container={container} placeholder="{{…}}" mono />
                </Field>
                <div className="gtm-field">
                  <div className="gtm-rows__head" style={{ maxWidth: 640 }}>
                    <span>{t("Wejście")}</span>
                    <span>{t("Wynik")}</span>
                    <span />
                  </div>
                  {(v.rows ?? []).map((r, i) => (
                    <div className="gtm-rows__row" key={i} style={{ maxWidth: 640, marginTop: 6 }}>
                      <input className="gtm-input gtm-input--mono" value={r.in} aria-label={t("Wejście")} onChange={(e) => setV({ ...v, rows: (v.rows ?? []).map((x, j) => (j === i ? { ...x, in: e.target.value } : x)) })} />
                      <input className="gtm-input gtm-input--mono" value={r.out} aria-label={t("Wynik")} onChange={(e) => setV({ ...v, rows: (v.rows ?? []).map((x, j) => (j === i ? { ...x, out: e.target.value } : x)) })} />
                      <button type="button" className="gtm-icon-btn" aria-label={t("Usuń wiersz")} onClick={() => setV({ ...v, rows: (v.rows ?? []).filter((_, j) => j !== i) })}>
                        −
                      </button>
                    </div>
                  ))}
                  <button type="button" className="gtm-btn gtm-btn--text" onClick={() => setV({ ...v, rows: [...(v.rows ?? []), { in: "", out: "" }] })}>
                    + {t("Dodaj wiersz")}
                  </button>
                </div>
                <label className="gtm-radio">
                  <input type="checkbox" checked={withDefault} onChange={(e) => setWithDefault(e.target.checked)} />
                  <span>{t("Ustaw wartość domyślną")}</span>
                </label>
                {withDefault && <input className="gtm-input" style={{ maxWidth: 320, marginLeft: 26 }} value={v.lookupDefault ?? ""} onChange={(e) => setV({ ...v, lookupDefault: e.target.value })} aria-label={t("Wartość domyślna")} />}
              </>
            )}
          </div>
        )}
      </section>
      {picking && (
        <Sheet title={t("Wybierz typ zmiennej")} onClose={() => (v ? setPicking(false) : onClose())} narrow>
          <div className="gtm-card">
            <ul className="gtm-picker">
              {VARIABLE_ORDER.map((x) => (
                <li key={x}>
                  <button type="button" onClick={() => pickType(x)}>
                    <VarIcon type={x} size={32} />
                    <span>
                      <strong>{t(VARIABLE_DEFS[x].label)}</strong>
                      <small>{t(VARIABLE_DEFS[x].description)}</small>
                    </span>
                  </button>
                </li>
              ))}
              <li className="gtm-picker__group">{t("Poza symulatorem")}</li>
              {VARIABLE_UNAVAILABLE.map((x) => (
                <li key={x} className="gtm-picker__off">
                  <button type="button" disabled>
                    <span className="gtm-ticon" style={{ background: "var(--gtm-line)" }}>
                      ·
                    </span>
                    <span>
                      <strong>{t(x)}</strong>
                      <small>{t("Niedostępne w symulatorze")}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Sheet>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ zmienne wbudowane */

export function BuiltInsConfig({ enabled, onChange, onClose }: { enabled: BuiltIn[]; onChange: (b: BuiltIn[]) => void; onClose: () => void }) {
  const t = useGt();
  return (
    <Sheet title={t("Skonfiguruj zmienne wbudowane")} onClose={onClose} narrow>
      <div className="gtm-card">
        {BUILT_INS.map((g) => (
          <div key={g.group} style={{ padding: "4px 20px 12px" }}>
            <div className="gtm-picker__group" style={{ padding: "12px 0 6px" }}>
              {t(g.group)}
            </div>
            {g.names.map((n) => (
              <label key={n} className="gtm-radio">
                <input type="checkbox" checked={enabled.includes(n)} onChange={(e) => onChange(e.target.checked ? [...enabled, n] : enabled.filter((x) => x !== n))} />
                <span>
                  {n}
                  {BUILT_IN_LABELS[n] !== n && <span className="gtm-muted"> · {t(BUILT_IN_LABELS[n])}</span>}
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export { Modal };
