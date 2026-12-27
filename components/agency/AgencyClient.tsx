"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { switchTeam } from "@/app/gra/actions";
import { agencyOpen, buyService, claimHelm, clientBrief, dropContract, releaseHelm, setSplit, takeClient, viewCampaign, type AgencyHome, type ClientPin, type ContractView } from "@/app/gra/agency-actions";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import { GoogleWorkspace } from "@/components/ads/google/GoogleWorkspace";
import { RedditWorkspace } from "@/components/ads/reddit/RedditWorkspace";
import { LinkedInWorkspace } from "@/components/ads/linkedin/LinkedInWorkspace";
import { MetaWorkspace } from "@/components/ads/meta/MetaWorkspace";
import { TikTokWorkspace } from "@/components/ads/tiktok/TikTokWorkspace";
import { CampaignReadonly } from "@/components/ads/panel/CampaignReadonly";
import { Icon } from "@/components/ads/ui";
import { AdsLangProvider, useFmt, useTx } from "@/components/ads/i18n";
import { TeamPicker } from "@/components/game/JoinForms";
import { LangSwitch, useLang } from "@/components/game/lang-context";
import { PackProvider } from "@/components/game/pack-context";
import { formatClock } from "@/lib/game/clock";
import type { Lang } from "@/lib/game/i18n";
import { places } from "@/lib/agency/rules";
import { CityMap, usePlatformLabel } from "./CityMap";
import { teamBackend } from "./teamBackend";
import { hasUnsaved, waitForSaved } from "./unsaved";

type Home = AgencyHome & { serverNow: number };
type BriefView = { title: string; lead: string; paragraphs: string[]; facts: { label: string; value: string }[] };

const WORKSPACES = { meta: MetaWorkspace, tiktok: TikTokWorkspace, google: GoogleWorkspace, reddit: RedditWorkspace, linkedin: LinkedInWorkspace } as const;

function hashCampaign(): number | null {
  const m = /[#&]k=(\d+)/.exec(window.location.hash);
  return m ? Number(m[1]) : null;
}

/** Po tylu ms bez ruchu myszy, dotyku i klawiatury karta przestaje podtrzymywać stery (serwer zwalnia je minutę później). */
const IDLE_MS = 60_000;

/** Odpytywanie stanu gry (co 3 s, w ukrytej karcie rzadziej, żeby stery nie wygasły od razu). */
function useAgencyState(code: string, lang: Lang) {
  const [home, setHome] = useState<Home | null>(null);
  const [lost, setLost] = useState(false);
  const [base, setBase] = useState({ at: 0, remaining: 0 });
  const active = useRef(0);
  const refresh = useCallback(async () => {
    try {
      const k = Date.now() - active.current < IDLE_MS ? hashCampaign() : null;
      const r = await fetch(`/api/gra/${code}/agencje${k ? `?k=${k}` : ""}`, { cache: "no-store" });
      if (r.status === 401) return setLost(true);
      if (!r.ok) return;
      const h = (await r.json()) as Home;
      setHome(h);
      setBase({ at: Date.now(), remaining: h.remainingS });
    } catch {
      /* sieć: następne odpytanie spróbuje ponownie */
    }
    // Język w zależnościach: po przełączeniu stan (teksty z serwera) wczytuje się od razu w nowym języku.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, lang]);
  useEffect(() => {
    active.current = Date.now();
    const seen = () => {
      const back = Date.now() - active.current > IDLE_MS;
      active.current = Date.now();
      if (back) void refresh();
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;
    for (const e of events) window.addEventListener(e, seen, { passive: true });
    return () => events.forEach((e) => window.removeEventListener(e, seen));
  }, [refresh]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      void refresh();
      timer = setTimeout(loop, document.hidden ? 15_000 : 3000);
    };
    timer = setTimeout(loop, 0);
    return () => clearTimeout(timer);
  }, [refresh]);
  return { home, lost, base, refresh };
}

function Clock({ running, base }: { running: boolean; base: { at: number; remaining: number } }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = running ? Math.max(0, base.remaining - Math.floor((now - base.at) / 1000)) : base.remaining;
  // Gra nie kończy się sama: po czasie rund (finał) zegar pokazuje ∞ zamiast 0:00.
  return <span className={`agency-clock${running && left > 0 && left < 300 ? " is-hot" : ""}`}>{running && left === 0 ? "∞" : formatClock(left)}</span>;
}

/**
 * Klient gracza „Wojny agencji”: biuro (mapa, zlecenia, ranking) albo kampania zlecenia (#k=<id>).
 * Język gracza (pl/uk/ru) z bazy, zmieniany przełącznikiem w pasku (PackProvider zapisuje go na serwerze);
 * menedżery reklam i teksty gry tłumaczy AdsLangProvider (lib/ads/i18n).
 */
export function AgencyClient({ code, lang }: { code: string; lang: Lang }) {
  return (
    <PackProvider packId="agencje" code={code} lang={lang}>
      <WithAdsLang>
        <AgencyGame code={code} />
      </WithAdsLang>
    </PackProvider>
  );
}

function WithAdsLang({ children }: { children: React.ReactNode }) {
  const { lang } = useLang();
  return <AdsLangProvider lang={lang}>{children}</AdsLangProvider>;
}

function AgencyGame({ code }: { code: string }) {
  const t = useTx();
  const fmt = useFmt();
  const { lang } = useLang();
  const { home, lost, base, refresh } = useAgencyState(code, lang);
  const [campaignId, setCampaignId] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pin, setPin] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setPin(sessionStorage.getItem(`gra-pin-${code}`) ?? ""), 0);
    return () => clearTimeout(timer);
  }, [code]);

  useEffect(() => {
    const sync = () => setCampaignId(hashCampaign());
    const timer = setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  // Komunikaty serwera bez znanego języka (np. wygasła sesja) są po polsku: t() je tłumaczy, przetłumaczone przechodzą bez zmian.
  const say = useCallback(
    (kind: "ok" | "error", text: string) => {
      const shown = t(text);
      setToast({ kind, text: shown });
      setTimeout(() => setToast((old) => (old?.text === shown ? null : old)), 6000);
    },
    [t],
  );

  const openCampaign = (id: number | null) => {
    if (id === null) history.pushState(null, "", window.location.pathname);
    else window.location.hash = `k=${id}`;
    setCampaignId(id);
  };

  if (lost)
    return (
      <div className="agency-root agency-center">
        <p>{t("Sesja wygasła. Odśwież stronę i dołącz ponownie nickiem i PIN-em.")}</p>
      </div>
    );
  if (!home)
    return (
      <div className="agency-root agency-center">
        <p className="agency-muted">{t("Łączę z miastem…")}</p>
      </div>
    );

  const me = home.standings.find((s) => s.id === home.me.teamId);
  const running = home.status === "running";
  const campaign = campaignId !== null ? home.contracts.flatMap((k) => k.campaigns.map((c) => ({ ...c, contract: k }))).find((c) => c.id === campaignId) : undefined;

  return (
    <div className="agency-root">
      <header className="agency-bar">
        <span className="agency-logo">
          {t("Wojna")} <em>{t("agencji")}</em>
        </span>
        {me && (
          <span className="agency-bar__team">
            {me.emoji} <strong>{me.name}</strong>
          </span>
        )}
        <span className="agency-bar__stat" title={t("Gotówka agencji: przychody ze zleceń i premie minus usługi")}>
          <Icon name="billing" size={16} /> {fmt.zl(me?.cash ?? 0)}
        </span>
        <span className="agency-bar__stat" title={t("Reputacja: zlecenia z oceną co najmniej 70%")}>
          {"★".repeat(Math.min(5, me?.stars ?? 0)) || "☆"} <span className="agency-muted">{t("reputacja")}</span>
        </span>
        <span className="agency-bar__round">{t("Runda {n}/4 · {name}", { n: home.round.id, name: home.round.name })}</span>
        <LangSwitch className="agency-lang" />
        <Clock running={running} base={base} />
      </header>
      {home.status === "paused" && <div className="agency-banner agency-banner--warn">{t("Pauza: słuchamy prowadzącego.")}</div>}
      {home.event && home.status !== "lobby" && home.status !== "finished" && (
        <div className="agency-event" role="status">
          <span className="agency-event__icon" aria-hidden="true">
            {home.event.icon}
          </span>
          <span>
            <strong>{home.event.title}.</strong> {home.event.text} <span className="agency-event__hint">{home.event.hint}</span>
          </span>
        </div>
      )}
      {toast && (
        <div className={`agency-banner agency-banner--${toast.kind}`} role="alert">
          {toast.text}
          <button type="button" className="agency-x" aria-label={t("Zamknij")} onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}

      {pin && (
        <div className="gra-overlay" role="dialog" aria-modal="true" aria-label={t("Twój PIN")}>
          <div className="gra-card gra-center gra-stack">
            <p>{t("Jesteś w grze! Twój PIN do powrotu, gdy zamkniesz przeglądarkę:")}</p>
            <p className="gra-pin">{pin}</p>
            <p className="gra-small gra-muted">{t("Zapisz go albo zrób zdjęcie. Nikomu nie podawaj.")}</p>
            <button
              type="button"
              className="agency-btn agency-btn--primary"
              autoFocus
              onClick={() => {
                sessionStorage.removeItem(`gra-pin-${code}`);
                setPin("");
              }}
            >
              {t("Zapisałem, gramy →")}
            </button>
          </div>
        </div>
      )}
      {home.status === "lobby" ? (
        <Lobby code={code} home={home} onDone={refresh} />
      ) : home.status === "finished" ? (
        <Gala home={home} />
      ) : campaign ? (
        <CampaignScreen key={campaign.id} code={code} campaign={campaign} onBack={() => openCampaign(null)} onChanged={refresh} say={say} />
      ) : (
        <Office code={code} home={home} picked={picked} onPick={setPicked} onOpen={openCampaign} onChanged={refresh} say={say} />
      )}
    </div>
  );
}

// ── Lobby ────────────────────────────────────────────────────────────────────────

function Lobby({ code, home, onDone }: { code: string; home: Home; onDone: () => void }) {
  const t = useTx();
  const fmt = useFmt();
  const [picked, setPicked] = useState<string | null>(null);
  const pickedClient = home.clients.find((c) => c.id === picked) ?? null;
  const [newTeam, setNewTeam] = useState<{ name: string; emoji: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const go = (input: Parameters<typeof switchTeam>[1]) =>
    start(async () => {
      const r = await switchTeam(code, input);
      if (!r.ok) return setError(r.error);
      setError("");
      setNewTeam(null);
      onDone();
    });
  return (
    <main className="agency-page agency-lobby">
      <section className="agency-card">
        <h1>{t("Czekamy na start")}</h1>
        <p className="agency-lead">{t("Jesteście agencją reklamową. Wszyscy klienci są już na mapie miasta (kliknijcie, żeby przeczytać brief), a Wy robicie dla nich kampanie w menedżerach reklam Meta, TikToka, Google i Reddita.")}</p>
        <ol className="agency-rules">
          <li>
            <strong>{t("Bierzcie zlecenia.")}</strong> {t("Klient przyjmuje najwyżej {agencies}, więc liczy się refleks. Najlepsza ocena u klienta daje premię „klient poleca”.", { agencies: fmt.plural(home.limits.perClient, "{n} agencję", "{n} agencje", "{n} agencji") })}
          </li>
          <li>
            <strong>{t("Stery ma jedna osoba.")}</strong> {t("Kampanię edytuje ten, kto trzyma stery; reszta widzi podgląd na żywo i podpowiada. Agencja prowadzi naraz do {contracts}: każde to osobne stery.", { contracts: fmt.plural(home.limits.active, "{n} zlecenia", "{n} zleceń", "{n} zleceń") })}
          </li>
          <li>
            <strong>{t("Zarabiacie na wyniku.")}</strong> {t("Honorarium × ocena kampanii + 10% zysku klienta. Za gotówkę kupicie pomoc stratega albo drugą szansę.")}
          </li>
          <li>
            <strong>{t("Uważajcie na rynek.")}</strong> {t("W rundach 2 i 3 przychodzą wydarzenia, które zmieniają koszty i zasady. Finał to klient na trzy platformy: jego brief już jest, a zlecenie otwiera się w ostatniej rundzie.")}
          </li>
          <li>
            <strong>{t("Kampanie są na polski rynek.")}</strong> {t("Teksty reklam, słowa kluczowe i adresy wpisujcie po polsku, tak jak zobaczą je klienci w Polsce.")}
          </li>
        </ol>
        <h2>{t("Wasza agencja")}</h2>
        <ul className="agency-mates">
          {home.mates.map((m) => (
            <li key={m.nickname}>
              {m.emoji} {m.nickname}
            </li>
          ))}
        </ul>
        {home.lobby && (
          <details className="agency-switch">
            <summary>{t("Zmień agencję")}</summary>
            <TeamPicker teams={home.lobby.teams} maxTeamSize={home.lobby.maxTeamSize} canCreate={home.lobby.canCreate} teamId={home.me.teamId} current={home.me.teamId} onPick={(id) => id !== home.me.teamId && go({ teamId: id })} newTeam={newTeam} onNewTeam={setNewTeam} />
            {newTeam && (
              <button type="button" className="agency-btn agency-btn--primary" disabled={busy || newTeam.name.trim().length < 2} onClick={() => go({ newTeam })}>
                {t("Załóż i przejdź")}
              </button>
            )}
            {error && <p className="agency-error">{t(error)}</p>}
          </details>
        )}
      </section>
      <section className="agency-card">
        <h2>{t("Miasto przed otwarciem")}</h2>
        <p className="agency-muted">{t("Wszyscy klienci są już na mapie. Kliknijcie klienta i przeczytajcie brief, zanim gra się zacznie.")}</p>
        <div className="agency-office__map">
          <CityMap clients={home.clients} myTeam={home.me.teamId} selected={picked} onPick={setPicked} />
          {pickedClient && <ClientCard code={code} client={pickedClient} myTeam={home.me.teamId} onClose={() => setPicked(null)} onTaken={() => setPicked(null)} say={() => undefined} readOnly />}
        </div>
      </section>
    </main>
  );
}

// ── Biuro: mapa, zlecenia, ranking ───────────────────────────────────────────────

function Office({ code, home, picked, onPick, onOpen, onChanged, say }: { code: string; home: Home; picked: string | null; onPick: (id: string | null) => void; onOpen: (id: number) => void; onChanged: () => void; say: (k: "ok" | "error", t: string) => void }) {
  const t = useTx();
  const client = home.clients.find((c) => c.id === picked) ?? null;
  return (
    <main className="agency-page agency-office">
      <section className="agency-card agency-office__map">
        <header className="agency-card__head">
          <h2>{t("Mapa klientów")}</h2>
          <p className="agency-muted">{home.round.lead}</p>
        </header>
        <CityMap clients={home.clients} myTeam={home.me.teamId} selected={picked} onPick={onPick} />
        {client && <ClientCard code={code} client={client} myTeam={home.me.teamId} onClose={() => onPick(null)} onTaken={(campaignId) => {
              onChanged();
              onPick(null);
              if (campaignId) onOpen(campaignId);
            }} say={say} />}
      </section>
      <aside className="agency-office__side">
        <section className="agency-card">
          <h2>{t("Wasze zlecenia")}</h2>
          {home.contracts.length === 0 ? (
            <p className="agency-muted">{t("Nie macie jeszcze zleceń. Kliknijcie klienta na mapie.")}</p>
          ) : (
            home.contracts.map((k) => <ContractCard key={k.id} code={code} k={k} services={home.services} cash={home.standings.find((s) => s.id === home.me.teamId)?.cash ?? 0} onOpen={onOpen} onChanged={onChanged} say={say} />)
          )}
        </section>
        <Ranking home={home} />
      </aside>
    </main>
  );
}

function ClientCard({ code, client, myTeam, onClose, onTaken, say, readOnly }: { code: string; client: ClientPin; myTeam: number; onClose: () => void; onTaken: (campaignId: number | null) => void; say: (k: "ok" | "error", t: string) => void; readOnly?: boolean }) {
  const t = useTx();
  const fmt = useFmt();
  const platformLabel = usePlatformLabel();
  const [busy, start] = useTransition();
  const mine = client.takers.some((x) => x.teamId === myTeam);
  const [brief, setBrief] = useState<BriefView | "loading" | "error" | null>(null);
  const loadBrief = () => {
    if (brief && brief !== "error") return;
    setBrief("loading");
    void clientBrief(code, client.id).then((r) => setBrief(r.ok ? r.brief : "error"));
  };
  return (
    <div className="agency-client" role="dialog" aria-label={t("Klient {name}", { name: client.name })}>
      <header>
        <span className={`agency-tag agency-tag--${client.platform}`}>{platformLabel(client.platform)}</span>
        <span className="agency-tag">{client.kind === "fix" ? t("Napraw konto") : t("Brief → kampania")}</span>
        {client.premium && <span className="agency-tag agency-tag--premium">Premium ★★</span>}
        <button type="button" className="agency-x" aria-label={t("Zamknij")} onClick={onClose}>
          ×
        </button>
      </header>
      <h3>{client.name}</h3>
      <p>{client.pitch}</p>
      <dl className="agency-facts">
        <div>
          <dt>{t("Honorarium")}</dt>
          <dd>{t("{fee} × ocena kampanii", { fee: fmt.zl(client.fee) })}</dd>
        </div>
        <div>
          <dt>{t("Dzielnica")}</dt>
          <dd>{client.district}</dd>
        </div>
        <div>
          <dt>{t("Przetarg")}</dt>
          <dd>
            {client.round === 4
              ? t("Finał: każda agencja dostaje to zlecenie")
              : [client.takers.map((x) => `${x.emoji} ${x.name}${x.pct !== null ? ` (${x.pct}%)` : ""}`).join(", "), t("wolne: {places}", { places: places(Math.max(0, (client.slots ?? 0) - client.takers.length), fmt.lang) })].filter(Boolean).join(" · ")}
          </dd>
        </div>
      </dl>
      <details className="agency-brief" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && loadBrief()}>
        <summary>{t("Brief klienta")}</summary>
        {brief === "loading" || brief === null ? (
          <p className="agency-muted">{t("Wczytuję brief…")}</p>
        ) : brief === "error" ? (
          <p className="agency-error">{t("Nie udało się wczytać briefu. Zamknij i otwórz ponownie.")}</p>
        ) : (
          <>
            <p>
              <strong>{brief.title}</strong>
            </p>
            {brief.paragraphs.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
            <dl className="agency-facts">
              {brief.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </details>
      {readOnly ? (
        <p className="agency-muted">{client.round === 4 ? t("Finał otwiera się w ostatniej rundzie.") : t("Zlecenia bierzecie po starcie gry.")}</p>
      ) : mine ? (
        <p className="agency-muted">{t("To Wasz klient. Kampanię znajdziecie w „Wasze zlecenia”.")}</p>
      ) : client.problem ? (
        <p className="agency-warn">{client.problem}</p>
      ) : (
        <button
          type="button"
          className="agency-btn agency-btn--primary"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await takeClient(code, client.id);
              if (!r.ok) return say("error", r.error);
              say("ok", t("Zlecenie od {name} jest Wasze. Stery ma osoba, która kliknęła.", { name: client.name }));
              onTaken(r.campaignId);
            })
          }
        >
          {busy ? t("Podpisujemy…") : t("Bierzemy to zlecenie")}
        </button>
      )}
    </div>
  );
}

function ContractCard({ code, k, services, cash, onOpen, onChanged, say }: { code: string; k: ContractView; services: AgencyHome["services"]; cash: number; onOpen: (id: number) => void; onChanged: () => void; say: (k: "ok" | "error", t: string) => void }) {
  const t = useTx();
  const fmt = useFmt();
  const platformLabel = usePlatformLabel();
  const [busy, start] = useTransition();
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return say("error", r.error ?? t("Nie udało się."));
      if (ok) say("ok", ok);
      onChanged();
    });
  const buy = (s: AgencyHome["services"][number]) =>
    start(async () => {
      const r = await buyService(code, k.id, s.id);
      if (!r.ok) return say("error", r.error);
      // Usługa, która nic by nie dała, nie kosztuje: pokazujemy samą odpowiedź.
      say("ok", r.free ? r.note : t("Kupione: {name}.", { name: s.name }));
      onChanged();
    });
  return (
    <article className={`agency-contract${k.status === "published" ? " is-done" : ""}`}>
      <header>
        <strong>{k.name}</strong>
        <span className="agency-muted">{k.final ? t("Finał") : fmt.zl(k.fee)}</span>
        {k.pct !== null && (
          <span className="agency-score">
            {k.pct}% · {fmt.zl(k.earned)}
            {k.bonus > 0 && ` + 👍 ${t("Premia „klient poleca”")}: ${fmt.zl(k.bonus)}`}
          </span>
        )}
      </header>
      {k.final && <SplitEditor code={code} k={k} onSaved={onChanged} say={say} />}
      <ul className="agency-camps">
        {k.campaigns.map((c) => (
          <li key={c.id}>
            <span className={`agency-tag agency-tag--${c.platform}`}>{platformLabel(c.platform)}</span>
            <span className="agency-camps__state">
              {c.published ? `${t("Opublikowana · {pct}%", { pct: c.pct ?? 0 })}${c.publishes > 1 ? ` · ${c.publishes}×` : ""}` : t("Wersja robocza")}
              <span className="agency-muted"> · {t("stery: {who}", { who: c.holder ? (c.mine ? t("Ty") : `${c.holder.emoji} ${c.holder.nickname}`) : t("wolne") })}</span>
            </span>
            {c.mine ? (
              <button type="button" className="agency-btn agency-btn--primary agency-btn--small" onClick={() => onOpen(c.id)}>
                {t("Edytuj")}
              </button>
            ) : c.holder ? (
              <button type="button" className="agency-btn agency-btn--small" onClick={() => onOpen(c.id)}>
                {t("Podgląd")}
              </button>
            ) : (
              <button
                type="button"
                className="agency-btn agency-btn--primary agency-btn--small"
                disabled={busy}
                onClick={() =>
                  start(async () => {
                    const r = await claimHelm(code, c.id);
                    if (!r.ok) return say("error", r.error);
                    onChanged();
                    onOpen(c.id);
                  })
                }
              >
                {t("Przejmij stery")}
              </button>
            )}
          </li>
        ))}
      </ul>
      {k.notes.length > 0 && (
        <ul className="agency-notes">
          {k.notes.map((n, i) => (
            <li key={i}>{n.note}</li>
          ))}
        </ul>
      )}
      <details className="agency-services">
        <summary>{t("Usługi agencji (gotówka: {cash})", { cash: fmt.zl(cash) })}</summary>
        {services.map((s) => (
          <button key={s.id} type="button" className="agency-service" disabled={busy || cash < s.cost || (s.id === "retry" && k.retryReady)} onClick={() => buy(s)} title={s.text}>
            <strong>{s.name}</strong> <span>{fmt.zl(s.cost)}</span>
            <small>{s.id === "retry" && k.retryReady ? t("Aktywna: następna publikacja bez kary.") : s.text}</small>
          </button>
        ))}
      </details>
      {k.status === "active" && !k.final && (
        <button type="button" className="agency-link" disabled={busy} onClick={() => window.confirm(t("Porzucić zlecenie od {name}? Miejsce w przetargu dostanie inna agencja.", { name: k.name })) && act(() => dropContract(code, k.id), t("Zlecenie porzucone."))}>
          {t("Porzuć zlecenie")}
        </button>
      )}
    </article>
  );
}

/**
 * Finał: suwaki podziału budżetu klienta na Meta / TikTok / Google (kwoty w zł, minimum platformy).
 * Podział zatwierdza się raz; wtedy powstają trzy kampanie z tymi kwotami.
 */
function SplitEditor({ code, k, onSaved, say }: { code: string; k: ContractView; onSaved: () => void; say: (k: "ok" | "error", t: string) => void }) {
  const t = useTx();
  const fmt = useFmt();
  const platformLabel = usePlatformLabel();
  const initial = k.split ?? { meta: 1 / 3, tiktok: 1 / 3, google: 1 / 3 };
  const [pct, setPct] = useState({ meta: Math.round(initial.meta * 100), tiktok: Math.round(initial.tiktok * 100), google: Math.round(initial.google * 100) });
  const [busy, start] = useTransition();
  const total = k.boss?.total ?? 0;
  const sum = pct.meta + pct.tiktok + pct.google;
  const amount = (p: keyof typeof pct) => (sum ? Math.round((pct[p] / sum) * total) : 0);
  const locked = k.campaigns.length > 0;
  if (locked && k.split)
    return (
      <p className="agency-split">
        <span>
          <strong>{t("Podział budżetu ({total}):", { total: fmt.zl(total) })}</strong> {(["meta", "tiktok", "google"] as const).map((p) => `${platformLabel(p)} ${fmt.zl(Math.round(k.split![p] * total))}`).join(" · ")}. {t("Każdy z Was bierze stery jednej platformy.")}
        </span>
      </p>
    );
  return (
    <div className="agency-split">
      <p>
        <strong>{t("Najpierw podzielcie budżet klienta ({total} na tydzień).", { total: fmt.zl(total) })}</strong> {t("Przeczytajcie brief: gdzie rezerwacja jest najtańsza i ile da się tam wydać? Premia za podział bliski temu, co naprawdę działa. Po zatwierdzeniu podziału nie zmienicie.")}
      </p>
      {k.boss && (
        <details className="agency-brief" open>
          <summary>{t("Brief klienta")}</summary>
          {k.boss.brief.paragraphs.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <dl className="agency-facts">
            {k.boss.brief.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {(["meta", "tiktok", "google"] as const).map((p) => {
        const low = k.boss && amount(p) < k.boss.min[p];
        return (
          <label key={p} className="agency-split__row">
            <span>{platformLabel(p)}</span>
            <input type="range" min={0} max={100} step={5} value={pct[p]} onChange={(e) => setPct({ ...pct, [p]: Number(e.target.value) })} aria-label={t("Udział: {platform}", { platform: platformLabel(p) })} />
            <span className={`agency-split__val${low ? " is-low" : ""}`} title={low ? t("Minimum platformy: {min}", { min: fmt.zl(k.boss!.min[p]) }) : undefined}>
              {fmt.zl(amount(p))}
            </span>
          </label>
        );
      })}
      <button
        type="button"
        className="agency-btn agency-btn--primary agency-btn--small"
        disabled={busy || sum === 0}
        onClick={() =>
          start(async () => {
            const r = await setSplit(code, k.id, pct);
            if (!r.ok) return say("error", r.error);
            say("ok", t("Podział zatwierdzony. Przejmijcie stery: jedna osoba na platformę."));
            onSaved();
          })
        }
      >
        {t("Zatwierdź podział")}
      </button>
    </div>
  );
}

function Ranking({ home }: { home: Home }) {
  const t = useTx();
  const fmt = useFmt();
  return (
    <section className="agency-card">
      <h2>{t("Ranking agencji")}</h2>
      <ol className="agency-rank">
        {home.standings.map((s) => (
          <li key={s.id} className={s.id === home.me.teamId ? "is-me" : ""}>
            <span className="agency-rank__pos">{s.rank}.</span>
            <span>
              {s.emoji} {s.name}
            </span>
            <span className="agency-rank__stars">{"★".repeat(Math.min(5, s.stars))}</span>
            <strong>{fmt.zl(s.cash)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Kampania zlecenia: workspace ze sterami albo podgląd ───────────────────────

type CampaignItem = ContractView["campaigns"][number] & { contract: ContractView };

function CampaignScreen({ code, campaign, onBack, onChanged, say }: { code: string; campaign: CampaignItem; onBack: () => void; onChanged: () => void; say: (k: "ok" | "error", t: string) => void }) {
  const t = useTx();
  const platformLabel = usePlatformLabel();
  const backend = useMemo(() => teamBackend(code), [code]);
  const [opened, setOpened] = useState<OpenedScenario | null>(null);
  const [busy, start] = useTransition();
  const mine = campaign.mine;

  useEffect(() => {
    if (!mine) return;
    let stop = false;
    void agencyOpen(code, String(campaign.id)).then((r) => {
      if (stop) return;
      if (r.ok) setOpened(r.opened);
      else say("error", r.error);
    });
    return () => {
      stop = true;
    };
  }, [code, campaign.id, mine, say]);

  /** Powrót do biura: ze sterami dopiero po zapisie ostatnich zmian (wyjście z ekranu wyłącza autozapis). */
  const leave = () =>
    start(async () => {
      if (mine) await waitForSaved(() => hasUnsaved(campaign.id));
      onBack();
    });

  const strip = (
    <div className="agency-helm">
      <button type="button" className="agency-btn agency-btn--small" onClick={leave}>
        {t("← Biuro agencji")}
      </button>
      <span>
        <strong>{campaign.contract.name}</strong> · {platformLabel(campaign.platform)} · {t("stery: {who}", { who: mine ? t("Ty") : campaign.holder ? `${campaign.holder.emoji} ${campaign.holder.nickname}` : t("wolne") })}
      </span>
      {mine ? (
        <button
          type="button"
          className="agency-btn agency-btn--small"
          disabled={busy}
          onClick={() =>
            start(async () => {
              // Ostatnie zmiany muszą dojść do serwera, zanim stery weźmie ktoś inny.
              await waitForSaved(() => hasUnsaved(campaign.id));
              await releaseHelm(code, campaign.id);
              onChanged();
              onBack();
            })
          }
        >
          {t("Oddaj stery")}
        </button>
      ) : (
        <button
          type="button"
          className="agency-btn agency-btn--primary agency-btn--small"
          disabled={busy}
          title={campaign.holder ? t("Stery są wolne dopiero, gdy trzymający je odda albo miną około 2 minuty bez jego aktywności.") : undefined}
          onClick={() =>
            start(async () => {
              const r = await claimHelm(code, campaign.id);
              if (!r.ok) return say("error", r.error);
              onChanged();
            })
          }
        >
          {t("Przejmij stery")}
        </button>
      )}
    </div>
  );

  if (!mine)
    return (
      <>
        {strip}
        <ReadonlyCampaign code={code} id={campaign.id} />
      </>
    );
  if (!opened) return strip;
  const Workspace = WORKSPACES[opened.scenario.platform] ?? null;
  return (
    <>
      {strip}
      <div className="ads-root agency-ads">
        <div className="ads-ribbon" role="note">
          <strong>{t("Symulator do nauki")}</strong> · {t("to nie jest prawdziwy menedżer reklam ani produkt Meta, TikToka, Google czy Reddita. Budżety są wirtualne.")}
        </div>
        {Workspace ? <Workspace backend={backend} opened={opened} rev={0} onBack={leave} onChanged={onChanged} /> : <p className="ads-page">{t("Ta platforma nie jest dostępna.")}</p>}
      </div>
    </>
  );
}

/** Podgląd kampanii kolegi przy sterach: odświeżany co 4 s, tylko gdy zmieniła się rewizja. */
function ReadonlyCampaign({ code, id }: { code: string; id: number }) {
  const t = useTx();
  const [view, setView] = useState<Awaited<ReturnType<typeof viewCampaign>> | null>(null);
  const rev = useRef(-1);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.hidden) return;
      const r = await viewCampaign(code, id);
      if (stop) return;
      if (!r.ok || r.revision !== rev.current) {
        rev.current = r.ok ? r.revision : -1;
        setView(r);
      }
    };
    void load();
    const timer = setInterval(load, 4000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [code, id]);
  if (!view) return <p className="agency-page agency-muted">{t("Wczytuję podgląd…")}</p>;
  if (!view.ok) return <p className="agency-page agency-error">{t(view.error)}</p>;
  return (
    <div className="agency-page">
      <p className="agency-muted">{t("Podgląd na żywo (bez edycji). Podpowiadajcie osobie przy sterach albo przejmijcie stery, gdy je odda.")}</p>
      <CampaignReadonly campaign={view.draft} draftOnly={!view.results} sim={view.results?.sim ?? null} grade={view.grade} scenario={view.scenario} decisions={[]} />
    </div>
  );
}

// ── Gala ─────────────────────────────────────────────────────────────────────────

function Gala({ home }: { home: Home }) {
  const t = useTx();
  const fmt = useFmt();
  const top = home.standings.slice(0, 3);
  return (
    <main className="agency-page agency-gala">
      <h1>{t("Gala agencji")}</h1>
      <ol className="agency-podium">
        {top.map((s) => (
          <li key={s.id} className={`agency-podium__place agency-podium__place--${s.rank}`}>
            <span className="agency-podium__emoji">{s.emoji}</span>
            <strong>{s.name}</strong>
            <span>{fmt.zl(s.cash)}</span>
            <span className="agency-muted">{t("{n}. miejsce", { n: s.rank })}</span>
          </li>
        ))}
      </ol>
      {home.awards && home.awards.length > 0 && (
        <section className="agency-awards">
          {home.awards.map((a) => {
            const teams = home.standings.filter((s) => a.teamIds.includes(s.id));
            return (
              <article key={a.title} className="agency-card">
                <h3>{a.title}</h3>
                {teams.map((team) => (
                  <p key={team.id}>
                    {team.emoji} <strong>{team.name}</strong>
                  </p>
                ))}
                <p className="agency-muted">{a.text}</p>
              </article>
            );
          })}
        </section>
      )}
      <Ranking home={home} />
    </main>
  );
}
