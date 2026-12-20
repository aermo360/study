"use client";

/**
 * Symulowany panel w stylu Microsoft Clarity: mapa kliknięć z filtrami, mapa przewijania z linią zgięcia,
 * pulpit sygnałów frustracji (telefon/komputer), nagrania sesji jako odtwarzane osie czasu i lejek.
 * Liczby przychodzą z serwera (z szumem gracza); tu tylko je pokazujemy.
 */
import { useEffect, useState } from "react";
import {
  blockTops,
  CLICK_FILTER_LABEL,
  DEVICE_LABEL,
  EVIDENCE_LABEL,
  EVIDENCE_TABS,
  SIGNAL_HELP,
  SIGNAL_LABEL,
  type ClickFilter,
  type Device,
  type EventKind,
  type EvidenceTab,
  type Recording,
  type Round,
} from "@/lib/clarity/model";
import { PageMock } from "./PageMock";

const int = (x: number) => Math.round(x).toLocaleString("pl-PL");
const pctFmt = (x: number, d = 1) => `${x.toLocaleString("pl-PL", { maximumFractionDigits: d, minimumFractionDigits: 0 })}%`;

type Props = {
  round: Round;
  selectable?: Set<string>;
  selected?: string | null;
  onSelect?: (id: string) => void;
  onSeen?: (tab: EvidenceTab) => void;
};

export function Evidence({ round, selectable, selected, onSelect, onSeen }: Props) {
  const [tab, setTab] = useState<EvidenceTab>("clicks");
  const [device, setDevice] = useState<Device>(round.device);
  const [filter, setFilter] = useState<ClickFilter>("all");
  const ev = round.evidence;

  const go = (t: EvidenceTab) => {
    setTab(t);
    onSeen?.(t);
  };

  return (
    <section className="cl-panel" aria-label="Panel analityczny">
      <div className="cl-panel__top">
        <span className="cl-panel__brand">
          <i aria-hidden>◉</i> Panel zachowań · {round.page.title}
        </span>
        <span className="cl-muted cl-small">
          {ev.period} · {int(ev.sessions.phone + ev.sessions.desktop)} sesji
        </span>
      </div>
      <div className="cl-tabs" role="tablist" aria-label="Dowody">
        {EVIDENCE_TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-on" : ""} onClick={() => go(t)}>
            {EVIDENCE_LABEL[t]}
          </button>
        ))}
      </div>

      {(tab === "clicks" || tab === "scroll") && (
        <div className="cl-seg" role="radiogroup" aria-label="Urządzenie">
          {(["phone", "desktop"] as Device[]).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={device === d} className={device === d ? "is-on" : ""} onClick={() => setDevice(d)}>
              {d === "phone" ? "📱" : "💻"} {DEVICE_LABEL[d]} <small>{int(ev.sessions[d])} sesji</small>
            </button>
          ))}
        </div>
      )}

      {tab === "clicks" && (
        <div className="cl-map">
          <div className="cl-filters" role="tablist" aria-label="Filtr kliknięć">
            {(Object.keys(CLICK_FILTER_LABEL) as ClickFilter[]).map((f) => (
              <button key={f} type="button" role="tab" aria-selected={filter === f} className={`cl-filter cl-filter--${f}${filter === f ? " is-on" : ""}`} onClick={() => setFilter(f)}>
                {CLICK_FILTER_LABEL[f]}
              </button>
            ))}
          </div>
          <div className="cl-map__grid">
            <PageMock url={round.page.url} device={device} blocks={round.blocks} overlay={{ mode: "clicks", hotspots: ev.clicks[device], filter }} selectable={selectable} selected={selected} onSelect={onSelect} />
            <TopElements round={round} device={device} filter={filter} />
          </div>
        </div>
      )}

      {tab === "scroll" && (
        <div className="cl-map">
          <p className="cl-muted cl-small">
            Kolor i liczba przy każdym elemencie: jaki odsetek osób przewinął stronę co najmniej do niego. Czerwony: prawie wszyscy, niebieski: mało kto. Przerywana linia: średnio tyle widać bez przewijania.
          </p>
          <div className="cl-map__grid">
            <PageMock url={round.page.url} device={device} blocks={round.blocks} overlay={{ mode: "scroll", scroll: ev.scroll[device] }} selectable={selectable} selected={selected} onSelect={onSelect} />
            <ScrollLegend round={round} device={device} />
          </div>
        </div>
      )}

      {tab === "signals" && <Dashboard round={round} />}
      {tab === "recordings" && <Recordings recordings={ev.recordings} />}
      {tab === "funnel" && <Funnel round={round} />}

      {onSelect && (tab === "clicks" || tab === "scroll") && <p className="cl-hint">Dotknij elementu na makiecie, żeby wskazać go w diagnozie.</p>}
    </section>
  );
}

function TopElements({ round, device, filter }: { round: Round; device: Device; filter: ClickFilter }) {
  const sessions = round.evidence.sessions[device];
  const rows = round.evidence.clicks[device]
    .map((h) => ({ h, v: h[filter], label: round.blocks.find((b) => b.id === h.el)?.label ?? h.el }))
    .filter((r) => r.v > 0)
    .sort((a, b) => b.v - a.v);
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="cl-top">
      <h3>Najczęściej klikane · {CLICK_FILTER_LABEL[filter].toLowerCase()}</h3>
      {rows.length === 0 ? (
        <p className="cl-muted">Brak kliknięć w tym filtrze.</p>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.h.el}>
              <span className="cl-top__label">{r.label}</span>
              <span className="cl-top__bar" aria-hidden>
                <span style={{ width: `${(r.v / max) * 100}%` }} className={`cl-top__fill cl-top__fill--${filter}`} />
              </span>
              <span className="cl-top__num">
                {int(r.v)}
                {filter !== "all" && <small> · {pctFmt((r.v / Math.max(1, r.h.all)) * 100, 0)} kliknięć</small>}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="cl-muted cl-small">Kliknięcia z {int(sessions)} sesji ({DEVICE_LABEL[device].toLowerCase()}).</p>
    </div>
  );
}

function ScrollLegend({ round, device }: { round: Round; device: Device }) {
  const s = round.evidence.scroll[device];
  const { tops } = blockTops(round.blocks, device);
  const rows = round.blocks.map((b, i) => ({ b, reach: s.reach[b.id] ?? 0, below: tops[i] >= s.fold }));
  return (
    <div className="cl-top">
      <h3>Ilu osób dotarło do elementu</h3>
      <ol>
        {rows.map(({ b, reach, below }) => (
          <li key={b.id}>
            <span className="cl-top__label">
              {b.label}
              {below && <small className="cl-below"> · pod linią zgięcia</small>}
            </span>
            <span className="cl-top__bar" aria-hidden>
              <span style={{ width: `${reach}%` }} className="cl-top__fill cl-top__fill--scroll" />
            </span>
            <span className="cl-top__num">{reach}%</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Dashboard({ round }: { round: Round }) {
  const ev = round.evidence;
  return (
    <div className="cl-dash">
      <div className="cl-tiles">
        {ev.signals.map((s) => {
          const high = Math.max(s.phone, s.desktop) >= 2 * s.norm;
          return (
            <div key={s.id} className={`cl-tile${high ? " is-high" : ""}`}>
              <div className="cl-tile__head">
                <strong>{SIGNAL_LABEL[s.id]}</strong>
                <span className={`cl-status ${high ? "is-high" : "is-ok"}`}>{high ? "⚠ powyżej normy" : "✓ w normie"}</span>
              </div>
              <div className="cl-tile__nums">
                <span>
                  📱 <b>{pctFmt(s.phone)}</b>
                  <small>telefon</small>
                </span>
                <span>
                  💻 <b>{pctFmt(s.desktop)}</b>
                  <small>komputer</small>
                </span>
              </div>
              <p className="cl-small cl-muted">
                % sesji z tym sygnałem · zwykle w sklepie ok. {pctFmt(s.norm, 0)}
              </p>
              <p className="cl-small">{SIGNAL_HELP[s.id]}</p>
            </div>
          );
        })}
      </div>
      <div className="cl-sessions">
        <span>
          📱 Telefon: <b>{int(ev.sessions.phone)}</b> sesji
        </span>
        <span>
          💻 Komputer: <b>{int(ev.sessions.desktop)}</b> sesji
        </span>
      </div>
      {ev.breakdown && (
        <div className="cl-breakdown">
          <h3>{ev.breakdown.title}</h3>
          <table className="cl-table">
            <tbody>
              {ev.breakdown.rows.map((r) => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="num">{r.unit === "%" ? pctFmt(r.value) : `${int(r.value)} ${r.unit}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const EVENT_ICON: Record<EventKind, string> = {
  view: "👀",
  click: "👆",
  dead: "⭕",
  rage: "😡",
  scroll: "↕️",
  error: "⚠️",
  back: "↩️",
  exit: "🚪",
  cart: "🛒",
  buy: "✅",
  type: "⌨️",
};

const OUTCOME: Record<Recording["outcome"], string> = {
  exit: "🚪 wyjście",
  back: "↩️ szybki powrót",
  cart: "🛒 koszyk",
  buy: "✅ zakup",
  signup: "📧 zapis",
};

function Recordings({ recordings }: { recordings: Recording[] }) {
  return (
    <div className="cl-recs">
      <p className="cl-muted cl-small">Wybrane nagrania sesji. Nagranie to przykład zachowania, a nie statystyka: sprawdź, czy pasuje do liczb z pulpitu i map.</p>
      {recordings.map((r, i) => (
        <Rec key={r.id} r={r} n={i + 1} />
      ))}
    </div>
  );
}

function Rec({ r, n }: { r: Recording; n: number }) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (at === null || at >= r.events.length - 1) return;
    const timer = setTimeout(() => setAt((a) => (a === null ? null : a + 1)), 1100);
    return () => clearTimeout(timer);
  }, [at, r.events.length]);
  const playing = at !== null && at < r.events.length - 1;
  return (
    <article className="cl-rec">
      <header>
        <strong>Nagranie {n}</strong>
        <span className="cl-muted">
          {r.device === "phone" ? "📱 telefon" : "💻 komputer"} · {r.length} · {r.source}
        </span>
        <span className={`cl-outcome cl-outcome--${r.outcome}`}>{OUTCOME[r.outcome]}</span>
        <button type="button" className="cl-btn cl-btn--sm" onClick={() => setAt(0)} disabled={playing}>
          {at === null ? "▶ Odtwórz" : playing ? "Odtwarzanie…" : "↻ Jeszcze raz"}
        </button>
      </header>
      <div className="cl-rec__track" aria-hidden>
        <span style={{ width: `${at === null ? 0 : ((at + 1) / r.events.length) * 100}%` }} />
      </div>
      <ol className="cl-rec__events">
        {r.events.map((e, i) => (
          <li key={i} className={`cl-ev cl-ev--${e.kind}${at !== null && i === at ? " is-now" : ""}${at !== null && i > at ? " is-later" : ""}`}>
            <span className="cl-ev__t">{e.t}</span>
            <span className="cl-ev__icon" aria-hidden>
              {EVENT_ICON[e.kind]}
            </span>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}

function Funnel({ round }: { round: Round }) {
  const { title, steps } = round.evidence.funnel;
  const first = steps[0];
  return (
    <div className="cl-funnel">
      <h3>{title}</h3>
      <p className="cl-muted cl-small">Z GA4, {round.evidence.period}. Użytkownicy na każdym etapie; w nawiasie: przejście z poprzedniego etapu.</p>
      <div className="cl-table-wrap">
        <table className="cl-table">
          <thead>
            <tr>
              <th>Etap</th>
              <th className="num">📱 Telefon</th>
              <th className="num">💻 Komputer</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s, i) => (
              <tr key={s.label}>
                <td>{s.label}</td>
                {(["phone", "desktop"] as Device[]).map((d) => (
                  <td key={d} className="num">
                    <span className="cl-fbar" aria-hidden>
                      <span style={{ width: `${(s[d] / Math.max(1, first[d])) * 100}%` }} />
                    </span>
                    {int(s[d])}
                    {i > 0 && <small> ({pctFmt((s[d] / Math.max(1, steps[i - 1][d])) * 100)})</small>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="cl-small">
        Od pierwszego do ostatniego etapu: 📱 <b>{pctFmt((steps[steps.length - 1].phone / Math.max(1, first.phone)) * 100)}</b> · 💻{" "}
        <b>{pctFmt((steps[steps.length - 1].desktop / Math.max(1, first.desktop)) * 100)}</b>
      </p>
    </div>
  );
}
