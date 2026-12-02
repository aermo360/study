"use client";

import { useState } from "react";
import { Modal } from "@/components/gtm/ui";
import { explainError } from "@/lib/auto/explain";
import { MODULE_DEFS, moduleTitle } from "@/lib/auto/modules";
import type { FormRecord, Run, Scenario } from "@/lib/auto/model";
import { SHEETS } from "@/lib/auto/world";
import type { CoachTarget } from "./Coach";
import { JsonView, ModuleIcon } from "./ui";

type Tab = "sheets" | "slack" | "gmail" | "crm" | "log";

const who = (records: FormRecord[], id: string) => {
  const r = records.find((x) => x.id === id);
  return r ? r.fields.imie || r.fields.email || id : id === "run" ? "uruchomienie" : id;
};

type Hint = { kind: "error" | "warn" | "info"; title: string; what: string; fix?: string; target?: CoachTarget; module?: number };

/** Co poszło nie tak w przebiegu, po ludzku: błędy modułów, filtry, które nic nie przepuściły, pusty scenariusz. */
export function runHints(run: Run, scenario: Scenario, records: FormRecord[]): Hint[] {
  const out: Hint[] = [];
  const title = (id: number) => {
    const m = scenario.modules.find((x) => x.id === id);
    return m ? `${m.id}. ${moduleTitle(m)}` : `Moduł ${id}`;
  };
  // Błędy, które zatrzymały albo pominęły pakiet (pogrupowane po module i rodzaju).
  const groups = new Map<string, { module: number; message: string; who: string[]; handled: string }>();
  for (const e of run.errors) {
    const ex = explainError(e.message);
    const key = `${e.module}|${ex.title}`;
    const g = groups.get(key) ?? { module: e.module, message: e.message, who: [], handled: e.handled };
    g.who.push(who(records, e.record));
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const ex = explainError(g.message);
    const effect = g.handled === "none" ? "Przebieg tego pakietu się zatrzymał" : g.handled === "ignore" ? "Pakiet pominięty" : "Użyto wartości zastępczych";
    out.push({
      kind: g.handled === "resume" ? "warn" : "error",
      module: g.module,
      title: `Moduł ${title(g.module)}: ${ex.title}`,
      what: `${ex.what} ${effect} (${g.who.slice(0, 3).join(", ")}${g.who.length > 3 ? ` i ${g.who.length - 3} więcej` : ""}).`,
      fix: ex.fix,
      target: { key: `module-${g.module}`, title: ex.title, text: `Kliknij ten moduł. ${ex.fix}` },
    });
  }
  // Błędy obsłużone ponowieniem: warto wiedzieć, że się zdarzyły.
  const failed = new Set(run.errors.map((e) => `${e.module}|${e.record}`));
  const retried = new Map<number, string>();
  for (const t of run.traces) if (t.error && !failed.has(`${t.module}|${t.record}`)) retried.set(t.module, t.error);
  for (const [module, message] of retried) {
    const ex = explainError(message);
    out.push({ kind: "info", module, title: `Moduł ${title(module)}: ${ex.title} – obsłużone ✓`, what: "Moduł zwrócił błąd, ale obsługa błędów ponowiła próbę i pakiet poszedł dalej." });
  }
  // Filtry, które niczego nie przepuściły.
  for (const st of run.links) {
    const l = scenario.links.find((x) => x.from === st.from && x.to === st.to);
    if (!l?.filter?.groups.some((g) => g.length) || st.in === 0 || st.passed > 0) continue;
    const label = l.filter.label ? `„${l.filter.label}”` : "bez nazwy";
    out.push({
      kind: "warn",
      title: `Filtr ${label} (moduł ${st.from} → ${st.to}) nie przepuścił żadnego z ${st.in} pakietów`,
      what: `Może tak ma być (np. w danych nie ma takich zgłoszeń), ale częściej warunek nie pasuje do danych. Kliknij bańkę modułu ${st.from} i porównaj, jakie wartości z niego wychodzą, z warunkiem filtra. Filtr porównuje słowa dosłownie: „Skarga” to nie „reklamacja”.`,
      target: { key: `filter-${st.from}-${st.to}`, title: "Ten filtr nic nie przepuścił", text: "Kliknij lejek, żeby zobaczyć warunki. Liczby pokazują: ile pakietów przeszło / ile dotarło." },
    });
  }
  // Scenariusz kończy się na wyzwalaczu.
  const trigger = scenario.modules.find((m) => MODULE_DEFS[m.type]?.trigger);
  if (trigger && !scenario.links.some((l) => l.from === trigger.id)) {
    out.push({
      kind: "info",
      title: "Scenariusz kończy się na wyzwalaczu",
      what: "Wyzwalacz zadziałał, ale nie ma za nim żadnego modułu, więc dane nigdzie nie trafiły.",
      fix: "Kliknij „+” obok pierwszego modułu i wybierz kolejny krok (np. Gemini).",
      target: { key: `add-${trigger.id}`, title: "Dodaj kolejny moduł", text: "Kliknij „+”, żeby dodać moduł za wyzwalaczem." },
    });
  }
  return out;
}

export function Hints({ hints, onShow, onOpenModule }: { hints: Hint[]; onShow: (t: CoachTarget) => void; onOpenModule: (id: number) => void }) {
  if (!hints.length) return null;
  return (
    <div className="auto-explains">
      {hints.map((h, i) => (
        <div key={i} className={`auto-explain${h.kind === "warn" ? " auto-explain--warn" : h.kind === "info" ? " auto-explain--info" : ""}`}>
          <strong>
            {h.kind === "error" ? "⚠ " : h.kind === "warn" ? "⚑ " : "ℹ "}
            {h.title}
          </strong>
          <p>{h.what}</p>
          {h.fix && (
            <p>
              <strong style={{ display: "inline" }}>Jak naprawić:</strong> {h.fix}
            </p>
          )}
          {(h.target || h.module) && (
            <div className="auto-explain__actions">
              {h.target && (
                <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onShow(h.target!)}>
                  👉 Pokaż gdzie
                </button>
              )}
              {h.module && h.kind !== "info" && (
                <button type="button" className="gtm-btn gtm-btn--small" onClick={() => onOpenModule(h.module!)}>
                  Otwórz ustawienia modułu {h.module}
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Efekty przebiegu jak w podglądzie aplikacji: arkusze, Slack, skrzynka, CRM i licznik operacji. */
export function RunPanel({
  run,
  records,
  scenario,
  runN,
  at,
  same,
  onShow,
  onOpenModule,
  onClose,
}: {
  run: Run;
  records: FormRecord[];
  scenario: Scenario;
  runN: number;
  at: string;
  same: boolean;
  onShow: (t: CoachTarget) => void;
  onOpenModule: (id: number) => void;
  onClose: () => void;
}) {
  const hints = runHints(run, scenario, records);
  const [tab, setTab] = useState<Tab>("sheets");
  const credits = run.ai.reduce((a, x) => a + x.credits, 0);
  const tokens = run.ai.reduce((a, x) => a + x.tokens, 0);
  const tabs: { id: Tab; label: string; n: number }[] = [
    { id: "sheets", label: "Arkusze Google", n: run.sheets.length },
    { id: "slack", label: "Slack", n: run.slack.length },
    { id: "gmail", label: "Gmail", n: run.mail.length },
    { id: "crm", label: "CRM", n: run.crm.length },
    { id: "log", label: "Przebieg", n: run.errors.length },
  ];
  return (
    <section key={runN} className="auto-run auto-run--flash" aria-label="Wynik przebiegu">
      <div className="auto-run__bar">
        <strong>
          Przebieg nr {runN} · {at}
        </strong>
        {same && <span className="gtm-badge" title="Model w symulatorze jest deterministyczny: ten sam scenariusz i te same dane dają ten sam wynik. Zmień coś w scenariuszu i uruchom ponownie.">wynik bez zmian</span>}
        <span className="gtm-small gtm-muted">
          Operacje: {run.operations} · wywołania AI: {run.ai.length} · kredyty AI: {credits} · tokeny: {tokens}
          {run.errors.length ? ` · błędy: ${run.errors.length}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <div className="auto-run__tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
              {t.label} {t.n ? <span className="gtm-badge">{t.n}</span> : null}
            </button>
          ))}
        </div>
        <button type="button" className="gtm-icon-btn" aria-label="Zamknij wynik" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="auto-run__body">
        <Hints hints={hints} onShow={onShow} onOpenModule={onOpenModule} />
        {tab === "sheets" &&
          (run.sheets.length === 0 ? (
            <p className="gtm-muted">Żaden wiersz nie trafił do arkuszy.</p>
          ) : (
            SHEETS.filter((s) => run.sheets.some((r) => r.sheet === s.id)).map((s) => (
              <div key={s.id} className="auto-sheet">
                <div className="auto-sheet__title">
                  ▦ {s.file} › <strong>{s.tab}</strong>
                </div>
                <div className="auto-sheet__scroll">
                  <table className="auto-sheet__table">
                    <thead>
                      <tr>
                        <th>#</th>
                        {s.headers.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {run.sheets
                        .filter((r) => r.sheet === s.id)
                        .map((r, i) => (
                          <tr key={i}>
                            <td>{i + 2}</td>
                            {s.headers.map((h) => (
                              <td key={h}>{r.values[h]}</td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          ))}
        {tab === "slack" &&
          (run.slack.length === 0 ? (
            <p className="gtm-muted">Brak wiadomości na Slacku.</p>
          ) : (
            <ul className="auto-msgs">
              {run.slack.map((m, i) => (
                <li key={i}>
                  <span className="auto-msgs__ch">{m.channel}</span>
                  <span className="auto-msgs__who">Bot Ziarno</span>
                  <p>{m.text}</p>
                </li>
              ))}
            </ul>
          ))}
        {tab === "gmail" &&
          (run.mail.length === 0 ? (
            <p className="gtm-muted">Skrzynka bez nowych wiadomości.</p>
          ) : (
            <ul className="auto-msgs">
              {run.mail.map((m, i) => (
                <li key={i}>
                  <span className={`gtm-badge ${m.kind === "sent" ? "gtm-badge--warn" : "gtm-badge--ok"}`}>{m.kind === "sent" ? "Wysłano" : "Wersja robocza"}</span>
                  <span className="auto-msgs__who">Do: {m.to}</span>
                  <strong className="auto-msgs__subj">{m.subject || "(bez tematu)"}</strong>
                  <p>{m.body}</p>
                </li>
              ))}
            </ul>
          ))}
        {tab === "crm" &&
          (run.crm.length === 0 ? (
            <p className="gtm-muted">Brak nowych kontaktów w CRM.</p>
          ) : (
            <ul className="auto-msgs">
              {run.crm.map((c, i) => (
                <li key={i}>
                  <strong>{c.name || c.email}</strong> · {c.email} {c.tag && <span className="gtm-badge">{c.tag}</span>}
                </li>
              ))}
            </ul>
          ))}
        {tab === "log" && (
          <>
            {run.errors.length === 0 ? (
              <p className="gtm-muted">Przebieg bez błędów.</p>
            ) : (
              <ul className="auto-msgs">
                {run.errors.map((e, i) => (
                  <li key={i} className="auto-msgs--error">
                    <strong>
                      Moduł {e.module} · {who(records, e.record)}
                    </strong>{" "}
                    <span className="gtm-badge">
                      {e.handled === "none" ? "przebieg zatrzymany" : e.handled === "ignore" ? "pakiet pominięty" : e.handled === "resume" ? "wartości zastępcze" : e.handled}
                    </span>
                    <p>{e.message}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="gtm-small gtm-muted">
              Operacja = jedno wykonanie modułu dla jednego pakietu (tak liczy Make). Kredyty AI: gemini-flash 1 na wywołanie, gemini-pro 5 (plus 1 na każde rozpoczęte 1000 tokenów).
            </p>
          </>
        )}
      </div>
    </section>
  );
}

/** Wejście i wyjście modułu w ostatnim przebiegu (każda operacja osobno). */
export function Inspector({ id, run, scenario, records, onClose }: { id: number; run: Run; scenario: Scenario; records: FormRecord[]; onClose: () => void }) {
  const m = scenario.modules.find((x) => x.id === id);
  const traces = run.traces.filter((t) => t.module === id);
  const [i, setI] = useState(0);
  const t = traces[Math.min(i, traces.length - 1)];
  return (
    <Modal
      title={
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          {m && <ModuleIcon module={m} size={30} />} {m ? `${m.id}. ${moduleTitle(m)}` : `Moduł ${id}`}
        </span>
      }
      onClose={onClose}
      wide
    >
      {traces.length === 0 ? (
        <p className="gtm-muted">Ten moduł nie wykonał się w ostatnim przebiegu.</p>
      ) : (
        <>
          <div className="auto-ops" role="tablist" aria-label="Operacje">
            {traces.map((x, k) => (
              <button key={k} type="button" role="tab" aria-selected={k === i} className={`${k === i ? "is-on" : ""}${x.error ? " is-error" : ""}`} onClick={() => setI(k)}>
                Operacja {k + 1}
                <small>{who(records, x.record)}</small>
              </button>
            ))}
          </div>
          {t && (
            <div className="auto-io">
              <div>
                <h3>Wejście</h3>
                <JsonView value={t.input} />
              </div>
              <div>
                <h3>{t.error ? "Błąd" : `Wyjście (${t.output.length} ${t.output.length === 1 ? "pakiet" : "pakiety"})`}</h3>
                {t.error ? (
                  <ErrorExplain message={t.error} />
                ) : (
                  <JsonView value={t.output.length === 1 ? t.output[0] : t.output} />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

/** Komunikat błędu modułu i jego wyjaśnienie (co się stało, jak naprawić). */
export function ErrorExplain({ message }: { message: string }) {
  const ex = explainError(message);
  return (
    <div className="auto-explain">
      <strong>⚠ {ex.title}</strong>
      <p>{ex.what}</p>
      <p>
        <strong style={{ display: "inline" }}>Jak naprawić:</strong> {ex.fix}
      </p>
      <p className="gtm-small gtm-muted" style={{ marginTop: 6 }}>
        Komunikat modułu: {message}
      </p>
    </div>
  );
}
