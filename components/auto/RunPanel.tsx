"use client";

import { useState } from "react";
import { Modal } from "@/components/gtm/ui";
import { moduleTitle } from "@/lib/auto/modules";
import type { FormRecord, Run, Scenario } from "@/lib/auto/model";
import { SHEETS } from "@/lib/auto/world";
import { JsonView, ModuleIcon } from "./ui";

type Tab = "sheets" | "slack" | "gmail" | "crm" | "log";

const who = (records: FormRecord[], id: string) => {
  const r = records.find((x) => x.id === id);
  return r ? r.fields.imie || r.fields.email || id : id === "run" ? "uruchomienie" : id;
};

/** Efekty przebiegu jak w podglądzie aplikacji: arkusze, Slack, skrzynka, CRM i licznik operacji. */
export function RunPanel({ run, records, onClose }: { run: Run; records: FormRecord[]; onClose: () => void }) {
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
    <section className="auto-run" aria-label="Wynik przebiegu">
      <div className="auto-run__bar">
        <strong>Wynik przebiegu</strong>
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
                  <div className="gtm-msg gtm-msg--error" style={{ margin: 0 }}>
                    {t.error}
                  </div>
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
