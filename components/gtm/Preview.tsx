"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CHANNEL_LABELS, buildUtmUrl, channelGroup, sessionSource } from "@/lib/gtm/checks";
import { FIRING_LABELS, OP_LABELS, TAG_DEFS } from "@/lib/gtm/defs";
import { show, startSession, step, type Session } from "@/lib/gtm/engine";
import { CONSENT_TYPES, type Container, type FiredTag, type GtmEvent, type Hit, type NotFiredTag, type Platform, type UtmLink } from "@/lib/gtm/model";
import { SITES, type SiteId } from "@/lib/gtm/sites";
import { useGt, useGtmLang } from "./i18n";
import { SiteView } from "./SiteView";
import { Modal, TagIcon, trigName } from "./ui";

/* ------------------------------------------------------------------ połączenie */

export function PreviewConnect({
  siteId,
  defaultUrl,
  utm,
  onConnect,
  onClose,
}: {
  siteId: SiteId;
  defaultUrl: string;
  utm?: UtmLink[];
  onConnect: (url: string) => void;
  onClose: () => void;
}) {
  const t = useGt();
  const site = SITES[siteId];
  const [url, setUrl] = useState(defaultUrl);
  const [error, setError] = useState<string | null>(null);
  const links = (utm ?? []).map((l) => buildUtmUrl(l)).filter(Boolean);
  const connect = () => {
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
    } catch {
      return setError(t("To nie jest poprawny adres."));
    }
    if (u.hostname.replace(/^www\./, "") !== site.domain) return setError(t("Kontener jest zainstalowany na {domain}. Podaj adres z tej domeny.", { domain: site.domain }));
    onConnect(u.toString());
  };
  return (
    <Modal
      title={t("Połącz Tag Assistant ze swoją witryną")}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="gtm-btn gtm-btn--text" onClick={onClose}>
            {t("Anuluj")}
          </button>
          <button type="button" className="gtm-btn gtm-btn--primary" onClick={connect}>
            {t("Połącz")}
          </button>
        </>
      }
    >
      <p className="gtm-muted" style={{ marginTop: 0 }}>
        {t("Podaj adres witryny, na której jest kontener. Strona otworzy się w trybie podglądu: tagi działają według bieżącego obszaru roboczego, bez publikowania.")}
      </p>
      <label className="gtm-field__label" htmlFor="pv-url">
        {t("Adres URL witryny")}
      </label>
      <input
        id="pv-url"
        className="gtm-input gtm-input--mono"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && connect()}
        autoFocus
      />
      {error && <div className="gtm-field__err">{error}</div>}
      <label className="gtm-radio" style={{ marginTop: 10 }}>
        <input type="checkbox" defaultChecked />
        <span>{t("Umieść sygnał debugowania w adresie URL")}</span>
      </label>
      <div className="gtm-field__label" style={{ marginTop: 14 }}>
        {t("Szybki wybór")}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {site.suggested.map((s) => (
          <button key={s.url} type="button" className="gtm-btn gtm-btn--small" onClick={() => setUrl(s.url)} title={s.url}>
            {t(s.label)}
          </button>
        ))}
      </div>
      {links.length > 0 && (
        <>
          <div className="gtm-field__label" style={{ marginTop: 14 }}>
            {t("Twoje linki UTM")}
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            {links.map((l) => (
              <button key={l} type="button" className="gtm-btn gtm-btn--small" style={{ justifyContent: "flex-start", overflow: "hidden", textOverflow: "ellipsis" }} onClick={() => setUrl(l)}>
                {l}
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ ekran podglądu */

type Tab = "tags" | "vars" | "dl" | "consent" | "errors" | Platform;


export function Preview({
  container,
  siteId,
  url,
  installed = true,
  onClose,
  getContainer,
  getInstalled,
}: {
  container: Container;
  siteId: SiteId;
  url: string;
  installed?: boolean;
  onClose: () => void;
  getContainer: () => Container;
  getInstalled?: () => boolean;
}) {
  const site = SITES[siteId];
  const lang = useGtmLang();
  const t = useGt();
  const [session, setSession] = useState<Session>(() => step(startSession(container, siteId, undefined, { lang, installed }), { kind: "visit", url }));
  const [selected, setSelected] = useState<number | "summary" | "latest">("latest");
  const [tab, setTab] = useState<Tab>("tags");
  const [layout, setLayout] = useState<"both" | "site" | "ta">("both");
  const [detail, setDetail] = useState<{ fired?: FiredTag; notFired?: NotFiredTag; ev: GtmEvent | null } | null>(null);
  const [address, setAddress] = useState<string | null>(null);

  const act = (st: Parameters<typeof step>[1]) => {
    setSession((s) => step(s, st));
    if (selected !== "summary") setSelected("latest");
  };

  const restart = () => {
    const current = session.page?.url ?? url;
    setSession(step(startSession(getContainer(), siteId, undefined, { lang, installed: getInstalled ? getInstalled() : installed }), { kind: "visit", url: current }));
    setSelected("latest");
  };

  // Zmiana języka w trakcie podglądu: ta sama strona od nowa, opisy zdarzeń i powody w nowym języku.
  const sessionLang = useRef(lang);
  const restartRef = useRef(restart);
  useEffect(() => {
    restartRef.current = restart;
  });
  useEffect(() => {
    if (sessionLang.current === lang) return;
    sessionLang.current = lang;
    restartRef.current();
  }, [lang]);

  const ev: GtmEvent | null = selected === "summary" ? null : selected === "latest" ? (session.events.filter((e) => e.event !== "").at(-1) ?? null) : (session.events.find((e) => e.n === selected) ?? null);
  const page = session.page;

  const pagesList = useMemo(() => {
    const out: { index: number; url: string; events: GtmEvent[] }[] = [];
    for (const e of session.events) {
      let p = out.find((x) => x.index === e.pageIndex);
      if (!p) {
        p = { index: e.pageIndex, url: e.url, events: [] };
        out.push(p);
      }
      if (e.url) p.url = e.url;
      p.events.push(e);
    }
    return out.reverse();
  }, [session.events]);

  const errorsFor = ev ? session.errors.filter((x) => x.eventN === ev.n) : session.errors;

  return (
    <div className="gtm-preview">
      <div className="gtm-preview__bar">
        <span className="gtm-head__mark" aria-hidden>
          TA
        </span>
        <strong>Tag Assistant</strong>
        {session.installed ? <span className="gtm-badge gtm-badge--ok">{t("Połączono")}</span> : <span className="gtm-badge gtm-badge--warn">{t("Nie znaleziono kontenera")}</span>}
        <span className="gtm-muted gtm-small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {container.publicId} · {site.domain}
        </span>
        <span className="gtm-head__spacer" />
        <div role="tablist" aria-label={t("Układ")} style={{ display: "flex", gap: 4 }}>
          {(["site", "both", "ta"] as const).map((l) => (
            <button key={l} type="button" className={`gtm-btn gtm-btn--small${layout === l ? " gtm-btn--primary" : ""}`} onClick={() => setLayout(l)}>
              {l === "site" ? t("Strona") : l === "both" ? t("Oba") : "Tag Assistant"}
            </button>
          ))}
        </div>
        <button type="button" className="gtm-btn gtm-btn--small" onClick={restart} title={t("Wczytaj bieżący obszar roboczy i odśwież stronę")}>
          ⟳ {t("Wczytaj zmiany")}
        </button>
        <button type="button" className="gtm-btn gtm-btn--small" onClick={onClose}>
          {t("Przerwij debugowanie")}
        </button>
      </div>
      <div className={`gtm-preview__split${layout === "site" ? " gtm-preview__split--site" : layout === "ta" ? " gtm-preview__split--ta" : ""}`}>
        <div className="gtm-browser" style={layout === "ta" ? { display: "none" } : undefined}>
          <div className="gtm-browser__bar">
            <div className="gtm-browser__dots" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            <button type="button" className="gtm-icon-btn" aria-label={t("Odśwież stronę")} onClick={() => page && act({ kind: "visit", url: page.url, referrer: session.referrer })} style={{ width: 26, height: 26 }}>
              ⟳
            </button>
            <input
              className="gtm-browser__url"
              value={address ?? page?.url ?? ""}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !address) return;
                try {
                  const u = new URL(/^https?:\/\//.test(address) ? address : `https://${address}`);
                  if (u.hostname.replace(/^www\./, "") === site.domain) act({ kind: "visit", url: u.toString() });
                } catch {
                  /* zły adres */
                }
                setAddress(null);
              }}
              onBlur={() => setAddress(null)}
              aria-label={t("Adres strony")}
            />
            <span className="gtm-browser__badge">{session.installed ? t("Tag Assistant połączony") : t("Brak kodu kontenera")}</span>
          </div>
          <div className="gtm-browser__page">
            {page && (
              <SiteView
                site={site}
                page={page}
                state={session.state}
                onClick={(key) => act({ kind: "click", key })}
                onSubmit={(key) => act({ kind: "submit", key })}
                onScroll={(percent) => act({ kind: "scroll", percent })}
              />
            )}
            {session.lastExternal && <div className="gtm-browser__toast">{t("Otwarto w nowej karcie: {url}", { url: session.lastExternal })}</div>}
          </div>
        </div>

        <div className="gtm-ta" style={layout === "site" ? { display: "none" } : undefined}>
          {!session.installed && (
            <div className="gtm-ta__missing">
              <strong>{t("Nie znaleziono kontenera {id} na tej stronie", { id: container.publicId })}</strong>
              <p>{t("Tag Assistant nie widzi Menedżera tagów, bo w kodzie strony nie ma fragmentu instalacyjnego. Otwórz „Kod strony”, wklej kod z Administracja → Zainstaluj Menedżera tagów do sekcji head, a potem kliknij „Wczytaj zmiany”.")}</p>
            </div>
          )}
          <div className="gtm-ta__side">
            <button type="button" className="gtm-ta__summary" style={{ width: "100%", border: 0, background: selected === "summary" ? "var(--gtm-blue-soft)" : "transparent" }} onClick={() => setSelected("summary")}>
              <span>{t("Podsumowanie")}</span>
              <span className="gtm-muted gtm-small">{t("{n} trafień", { n: session.hits.length })}</span>
            </button>
            {pagesList.map((p) => (
              <div key={p.index}>
                <div className="gtm-ta__page">{p.url.replace(/^https?:\/\//, "")}</div>
                {[...p.events].reverse().map((e) => {
                  const current = ev?.n === e.n;
                  return (
                    <button key={e.n} type="button" className={`gtm-ta__ev${e.event === "" ? " gtm-ta__ev--msg" : ""}`} aria-current={current} onClick={() => setSelected(e.n)}>
                      <b>{e.n}</b>
                      <span>{e.label}</span>
                      {e.fired.length > 0 && <span className="gtm-badge gtm-badge--ok">{e.fired.length}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="gtm-ta__main">
            <div className="gtm-ta__tabs" role="tablist">
              {(
                [
                  ["tags", t("Tagi")],
                  ["vars", t("Zmienne")],
                  ["dl", t("Warstwa danych")],
                  ["consent", t("Zgoda")],
                  ["errors", session.errors.length ? t("Błędy ({n})", { n: session.errors.length }) : t("Błędy")],
                  ["ga4", "GA4"],
                  ["meta", "Meta"],
                  ["tiktok", "TikTok"],
                  ["ads", "Google Ads"],
                  ["clarity", "Clarity"],
                ] as [Tab, string][]
              ).map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="gtm-ta__content">
              {tab === "tags" && <TagsTab session={session} ev={ev} onDetail={(d) => setDetail({ ...d, ev })} />}
              {tab === "vars" && <VarsTab ev={ev} />}
              {tab === "dl" && <DataLayerTab ev={ev} />}
              {tab === "consent" && <ConsentTab ev={ev} session={session} />}
              {tab === "errors" &&
                (errorsFor.length ? (
                  <ul className="gtm-issues">
                    {errorsFor.map((x, i) => (
                      <li key={i}>
                        <strong>{x.tagName}</strong> {t("(zdarzenie {n})", { n: x.eventN })}: {x.message}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="gtm-muted">{ev ? t("Brak błędów przy tym zdarzeniu.") : t("Brak błędów.")}</p>
                ))}
              {(tab === "ga4" || tab === "meta" || tab === "tiktok" || tab === "ads" || tab === "clarity") && <Receiver platform={tab} session={session} ev={ev} />}
            </div>
          </div>
        </div>
      </div>
      {detail && <TagDetail container={session.container} detail={detail} hits={session.hits} onClose={() => setDetail(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ zakładki */

function TagsTab({ session, ev, onDetail }: { session: Session; ev: GtmEvent | null; onDetail: (d: { fired?: FiredTag; notFired?: NotFiredTag }) => void }) {
  const t = useGt();
  const c = session.container;
  if (!ev) {
    const counts = new Map<string, number>();
    for (const e of session.events) for (const f of e.fired) counts.set(f.tagId, (counts.get(f.tagId) ?? 0) + 1);
    const fired = c.tags.filter((t) => counts.has(t.id));
    const not = c.tags.filter((t) => !counts.has(t.id));
    return (
      <>
        <h4>{t("Tagi uruchomione")}</h4>
        {fired.length ? (
          <div className="gtm-tagcards">
            {fired.map((tg) => (
              <div key={tg.id} className="gtm-tagcard gtm-tagcard--ok">
                <strong>{tg.name}</strong>
                <small>{t(TAG_DEFS[tg.type].label)}</small>
                <small>{counts.get(tg.id) === 1 ? t("Uruchomiono 1 raz") : t("Uruchomiono {n} razy", { n: counts.get(tg.id) ?? 0 })}</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="gtm-muted">{t("Żaden tag się jeszcze nie uruchomił.")}</p>
        )}
        <h4>{t("Tagi nieuruchomione")}</h4>
        {not.length ? (
          <div className="gtm-tagcards">
            {not.map((tg) => (
              <div key={tg.id} className="gtm-tagcard gtm-tagcard--no">
                <strong>{tg.name}</strong>
                <small>{t(TAG_DEFS[tg.type].label)}</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="gtm-muted">{t("Brak.")}</p>
        )}
        <p className="gtm-small gtm-muted">{t("Kliknij zdarzenie po lewej, żeby zobaczyć, dlaczego tag się uruchomił albo nie.")}</p>
      </>
    );
  }
  if (ev.event === "") return <p className="gtm-muted">{t("To komunikat (np. zmiana zgody), nie zdarzenie: nie uruchamia reguł.")}</p>;
  const reason: Record<NotFiredTag["reason"], string> = {
    trigger: t("Reguła nie została spełniona"),
    blocked: t("Zablokowany przez wyjątek"),
    consent: t("Zablokowany: brak wymaganej zgody"),
    paused: t("Tag wstrzymany"),
    once: t("Już uruchomiony na tej stronie (Raz na stronę)"),
  };
  return (
    <>
      <h4>{t("Tagi uruchomione przy: {label}", { label: ev.label })}</h4>
      {ev.fired.length ? (
        <div className="gtm-tagcards">
          {ev.fired.map((f) => {
            const tg = c.tags.find((x) => x.id === f.tagId);
            return (
              <button key={f.tagId} type="button" className={`gtm-tagcard ${f.status === "ok" ? "gtm-tagcard--ok" : "gtm-tagcard--consent"}`} onClick={() => onDetail({ fired: f })}>
                <strong>{f.name}</strong>
                <small>{tg ? t(TAG_DEFS[tg.type].label) : ""}</small>
                <small>{f.status === "ok" ? t("Uruchomiono") : t("Uruchomiono: tryb zgody, bez plików cookie")}</small>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="gtm-muted">{t("Brak.")}</p>
      )}
      <h4>{t("Tagi nieuruchomione")}</h4>
      {ev.notFired.length ? (
        <div className="gtm-tagcards">
          {ev.notFired.map((n) => (
            <button key={n.tagId} type="button" className={`gtm-tagcard ${n.reason === "trigger" ? "gtm-tagcard--no" : "gtm-tagcard--consent"}`} onClick={() => onDetail({ notFired: n })}>
              <strong>{n.name}</strong>
              <small>{reason[n.reason]}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="gtm-muted">{t("Brak.")}</p>
      )}
    </>
  );
}

function VarsTab({ ev }: { ev: GtmEvent | null }) {
  const t = useGt();
  if (!ev) return <p className="gtm-muted">{t("Wybierz zdarzenie po lewej: zmienne mają wartości w chwili konkretnego zdarzenia.")}</p>;
  if (ev.event === "") return <p className="gtm-muted">{t("Komunikat bez zdarzenia: zmienne liczą się przy zdarzeniach.")}</p>;
  return (
    <table className="gtm-kv">
      <thead>
        <tr>
          <th>{t("Zmienna")}</th>
          <th>{t("Wartość")}</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(ev.vars).map(([k, v]) => (
          <tr key={k}>
            <th>{k}</th>
            <td>{v === "undefined" ? <span className="gtm-muted">undefined</span> : v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DataLayerTab({ ev }: { ev: GtmEvent | null }) {
  const t = useGt();
  if (!ev) return <p className="gtm-muted">{t("Wybierz zdarzenie po lewej.")}</p>;
  return (
    <>
      <h4>{t("Wiadomość wypchnięta do warstwy danych (zdarzenie {n})", { n: ev.n })}</h4>
      <pre className="gtm-json">dataLayer.push({JSON.stringify(ev.push, null, 2)})</pre>
      <h4>{t("Warstwa danych po tym zdarzeniu")}</h4>
      <pre className="gtm-json">{JSON.stringify(ev.model, null, 2)}</pre>
    </>
  );
}

function ConsentTab({ ev, session }: { ev: GtmEvent | null; session: Session }) {
  const t = useGt();
  const state = ev?.consent ?? session.consent;
  const first = session.events.find((e) => e.pageIndex === (ev?.pageIndex ?? session.pageIndex));
  return (
    <>
      <p className="gtm-muted" style={{ marginTop: 0 }}>
        {ev ? t("Stan zgody przy zdarzeniu {n}.", { n: ev.n }) : t("Stan zgody teraz.")} {t("Baner zgody na stronie ustawia wartości domyślne (wszystko „denied”) i aktualizuje je po kliknięciu.")}
      </p>
      <table className="gtm-kv">
        <thead>
          <tr>
            <th>{t("Typ zgody")}</th>
            <th>{t("Domyślna na stronie")}</th>
            <th>{ev ? t("Przy zdarzeniu") : t("Bieżąca")}</th>
          </tr>
        </thead>
        <tbody>
          {CONSENT_TYPES.map((c) => (
            <tr key={c}>
              <th>{c}</th>
              <td>{first ? "denied" : "–"}</td>
              <td className={state[c] === "granted" ? "gtm-ok" : "gtm-no"}>{state[c]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Receiver({ platform, session, ev }: { platform: Platform; session: Session; ev: GtmEvent | null }) {
  const t = useGt();
  const lang = useGtmLang();
  const hits = session.hits.filter((h) => h.platform === platform);
  const landing = session.events.find((e) => e.event === "gtm.js");
  const src = landing ? sessionSource(landing.url, "", lang) : null;
  const serverIds = new Set(hits.filter((h) => h.server).map((h) => String(h.params.event_id)));
  const browserIds = new Set(hits.filter((h) => !h.server && h.params.event_id !== undefined).map((h) => `${h.event}:${String(h.params.event_id)}`));
  const intro: Record<Platform, string> = {
    ga4: t("Zdarzenia, które dotarły do GA4 (jak w widoku DebugView). Sygnały bez zgody na analytics_storage GA4 modeluje i nie pokazuje w DebugView."),
    meta: t("Zdarzenia z przeglądarki (piksel) i z serwera sklepu (Conversions API). Ten sam zakup z tym samym Event ID Meta liczy raz."),
    tiktok: t("Zdarzenia piksela TikTok (jak w narzędziu testowania zdarzeń)."),
    ads: t("Konwersje wysłane do Google Ads. gclid zapisuje tag łączący konwersje."),
    clarity: t("Wczytania skryptu Microsoft Clarity. Każde wczytanie zaczyna nagrywanie strony."),
  };
  return (
    <>
      <p className="gtm-muted gtm-small" style={{ marginTop: 0 }}>
        {intro[platform]}
      </p>
      {platform === "ga4" && src && (
        <div className="gtm-recv__src">
          <span>
            {t("Źródło / medium sesji:")} <strong>{src.source} / {src.medium}</strong>
          </span>
          <span>{t("Kampania: {campaign}", { campaign: src.campaign })}</span>
          <span>{t("Kanał: {channel}", { channel: t(CHANNEL_LABELS[src.source === "(direct)" ? "Direct" : channelGroup(src.source, src.medium)]) })}</span>
        </div>
      )}
      {!hits.length && <p className="gtm-muted">{t("Jeszcze nic nie dotarło.")}</p>}
      <div className="gtm-recv">
        {[...hits].reverse().map((h: Hit) => {
          const dedup = platform === "meta" && ((h.server && browserIds.has(`${h.event}:${String(h.params.event_id)}`)) || (!h.server && h.params.event_id !== undefined && serverIds.has(String(h.params.event_id))));
          const mine = ev && h.eventN === ev.n;
          return (
            <div key={h.n} className="gtm-recv__hit" style={{ opacity: platform === "ga4" && !h.consentOk ? 0.55 : 1, borderColor: mine ? "var(--gtm-blue)" : undefined }}>
              <header>
                <strong>{h.event}</strong>
                <span className="gtm-badge">{h.server ? t("Serwer") : t("Przeglądarka")}</span>
                {!h.consentOk && <span className="gtm-badge gtm-badge--warn">{t("bez zgody: sygnał bez cookies")}</span>}
                {dedup && <span className="gtm-badge gtm-badge--ok">{t("Deduplikowane")}</span>}
                <span className="gtm-muted gtm-small">
                  {h.account} · {t("zdarzenie {n}", { n: h.eventN })} · {new URL(h.url).pathname}
                </span>
              </header>
              <div className="gtm-recv__params">
                {Object.entries(h.params)
                  .filter(([k]) => !(platform === "ga4" && ["page_location", "page_title", "page_referrer"].includes(k) && h.event !== "page_view"))
                  .map(([k, v]) => `${k}: ${show(v)}`)
                  .join(" · ") || t("bez parametrów")}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function TagDetail({ container, detail, hits, onClose }: { container: Container; detail: { fired?: FiredTag; notFired?: NotFiredTag; ev: GtmEvent | null }; hits: Hit[]; onClose: () => void }) {
  const t = useGt();
  const id = detail.fired?.tagId ?? detail.notFired?.tagId;
  const tag = container.tags.find((x) => x.id === id);
  if (!tag) return null;
  const def = TAG_DEFS[tag.type];
  const sent = detail.fired ? hits.filter((h) => detail.fired!.hits.includes(h.n)) : [];
  const checks = detail.notFired?.triggers ?? [];
  return (
    <Modal title={tag.name} onClose={onClose} wide>
      <div className="gtm-type-row">
        <TagIcon type={tag.type} />
        <span>
          <strong>{t(def.label)}</strong>
          <br />
          <small className="gtm-muted">{detail.fired ? (detail.fired.status === "ok" ? t("Uruchomiono") : t("Uruchomiono w trybie zgody (bez plików cookie)")) : t("Nie uruchomiono")}</small>
        </span>
      </div>
      <h4 className="gtm-field__label" style={{ marginTop: 12 }}>
        {t("Właściwości")}
      </h4>
      <table className="gtm-kv">
        <tbody>
          {def.fields.map((f) => {
            const v = tag.params[f.key];
            const text = typeof v === "string" ? v : typeof v === "boolean" ? (v ? t("tak") : t("nie")) : (v ?? []).map((r) => `${r.name} = ${r.value}`).join("; ");
            return text ? (
              <tr key={f.key}>
                <th>{t(f.label)}</th>
                <td>{text}</td>
              </tr>
            ) : null;
          })}
          <tr>
            <th>{t("Opcje uruchamiania")}</th>
            <td>{t(FIRING_LABELS[tag.firingOption])}</td>
          </tr>
          <tr>
            <th>{t("Zgoda")}</th>
            <td>{tag.consent.mode === "require" ? t("wymaga: {types}", { types: tag.consent.types.join(", ") }) : def.builtInConsent.length ? t("wbudowana: {types}", { types: def.builtInConsent.join(", ") }) : t("brak wymogu")}</td>
          </tr>
        </tbody>
      </table>
      {sent.length > 0 && (
        <>
          <h4 className="gtm-field__label" style={{ marginTop: 12 }}>
            {t("Wysłane dane (wartości zmiennych w chwili zdarzenia)")}
          </h4>
          {sent.map((h) => (
            <pre key={h.n} className="gtm-json">
              {h.platform} · {h.account} · {h.event}
              {"\n"}
              {JSON.stringify(h.params, null, 2)}
            </pre>
          ))}
        </>
      )}
      {detail.fired && (
        <p className="gtm-small gtm-muted">
          {t("Uruchomiony przez: {via}", { via: detail.fired.via.join(", ") })}
        </p>
      )}
      {checks.length > 0 && (
        <>
          <h4 className="gtm-field__label" style={{ marginTop: 12 }}>
            {detail.notFired?.reason === "blocked" ? t("Reguły uruchamiające i wyjątki") : t("Reguły uruchamiające")}
          </h4>
          {checks.map((tr, i) => (
            <div key={`${tr.triggerId}-${i}`} style={{ marginBottom: 8 }}>
              <div className="gtm-check">
                <span className={tr.ok ? "gtm-ok" : "gtm-no"}>{tr.ok ? "✓" : "✗"}</span>
                <span>
                  <strong>{trigName(tr.name, t)}</strong>
                  {tr.reason && <span className="gtm-muted"> · {tr.reason}</span>}
                </span>
              </div>
              {tr.checks.map((c, j) => (
                <div key={j} className="gtm-check" style={{ paddingLeft: 20 }}>
                  <span className={c.ok ? "gtm-ok" : "gtm-no"}>{c.ok ? "✓" : "✗"}</span>
                  <span>
                    <code>{c.condition.variable}</code> {t(OP_LABELS[c.condition.op])} <code>{c.condition.value}</code>
                    <span className="gtm-muted"> · {t("bieżąca wartość:")} </span>
                    <code>{c.actual}</code>
                  </span>
                </div>
              ))}
            </div>
          ))}
        </>
      )}
      {detail.notFired?.reason === "consent" && (
        <div className="gtm-msg">
          {t("Tag wymaga zgody {types}, a przy tym zdarzeniu jej nie było. To dobrze, jeśli użytkownik jeszcze nie kliknął w baner albo odmówił.", { types: tag.consent.types.join(", ") })}
        </div>
      )}
    </Modal>
  );
}
