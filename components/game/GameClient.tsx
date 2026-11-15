"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { getMap, playCard, switchTeam, type MapWorld } from "@/app/gra/actions";
import { TeamPicker, type TeamOption } from "./JoinForms";
import type { CardInfo } from "@/lib/game/cards";
import { formatClock } from "@/lib/game/clock";
import { worldOf } from "@/lib/game/packs/types";
import type { WorldId } from "@/lib/game/types";
import { packMeta } from "@/lib/game/packs";
import { translateFeed } from "@/lib/game/i18n/feed";
import { LangSwitch, useLang, useT } from "./lang-context";
import { PackLogo, PackProvider, usePack } from "./pack-context";
import { secondsLeft, useNow } from "./hooks";
import { CodeBlock, Rich } from "./Rich";
import type { ChatMessage } from "@/lib/game/data";
import { Adventure, type Mate } from "./adventure/Adventure";
import { store } from "@/lib/game/storage";
import { Chat } from "./Chat";
import { TaskRunner } from "./TaskRunner";

export type GameState = {
  status: "lobby" | "running" | "paused" | "finished";
  remainingS: number;
  cardsEnabled: boolean;
  me: { id: number; nickname: string; emoji: string; teamId: number; points: number; streak: number; boost: boolean };
  teams: { id: number; name: string; emoji: string; score: number; members: number; rank: number }[];
  teammates: { nickname: string; emoji: string; points: number }[];
  nearby: Mate[];
  cards: (CardInfo & { id: number })[];
  shielded: boolean;
  targets: { id: number; name: string; emoji: string; cooldown: number }[];
  effects: { kind: string; untilMs: number }[];
  feed: { id: number; kind: string; message: string; teamOnly: boolean; at: string }[];
  serverNow: number;
  chatEnabled: boolean;
  muted: boolean;
  chat: ChatMessage[];
  /** Wiadomości ukryte przez prowadzącego (znikają też z już pobranych). */
  chatHidden: number[];
  /** Tylko w lobby: wszystkie drużyny (także puste) do przejścia albo założenia nowej. */
  lobby: { teams: TeamOption[]; maxTeamSize: number; canCreate: boolean } | null;
};

const POLL_MS = 3000;

function usePolledState(code: string) {
  const [state, setState] = useState<GameState | null>(null);
  const [lost, setLost] = useState(false);
  const [skew, setSkew] = useState(0);
  const [base, setBase] = useState({ at: 0, remaining: 0 });
  // Czat: zbierane wiadomości (polling dociąga tylko nowsze od ostatniej znanej).
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const lastChat = useRef(0);
  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/gra/${code}/stan${lastChat.current ? `?chat=${lastChat.current}` : ""}`, { cache: "no-store" });
      if (r.status === 401) return setLost(true);
      if (!r.ok) return;
      const s = (await r.json()) as GameState;
      const now = Date.now();
      setSkew(now - s.serverNow);
      setBase({ at: now, remaining: s.remainingS });
      setState(s);
      const hidden = new Set(s.chatHidden ?? []);
      if (hidden.size) setChat((old) => (old.some((m) => hidden.has(m.id)) ? old.filter((m) => !hidden.has(m.id)) : old));
      if (s.chat.length) {
        lastChat.current = Math.max(lastChat.current, ...s.chat.map((m) => m.id));
        setChat((old) => {
          const ids = new Set(old.map((m) => m.id));
          return [...old, ...s.chat.filter((m) => !ids.has(m.id))].slice(-150);
        });
      }
    } catch {
      /* chwilowy brak sieci: następne odpytanie spróbuje ponownie */
    }
  }, [code]);
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);
  return { state, lost, skew, base, refresh, chat };
}

/** Zegar odliczający lokalnie między odpytaniami serwera. */
function Clock({ state, base }: { state: GameState; base: { at: number; remaining: number } }) {
  const now = useNow();
  const left = secondsLeft(state.status === "running", base, now);
  return <span className={`gra-clock ${left < 300 && state.status === "running" ? "gra-hot" : ""}`}>⏱ {formatClock(left)}</span>;
}

function Hud({
  state,
  base,
  onCheat,
  mode,
  onMode,
}: {
  state: GameState;
  base: { at: number; remaining: number };
  onCheat?: () => void;
  mode?: "adventure" | "list";
  onMode: (m: "adventure" | "list") => void;
}) {
  const t = useT();
  const myTeam = state.teams.find((x) => x.id === state.me.teamId);
  return (
    <header className="gra-hud">
      <PackLogo />
      <span className="gra-hud__me">
        {state.me.emoji} {state.me.nickname}
      </span>
      <span className="gra-hud__pts">{t("{points} pkt", { points: state.me.points })}</span>
      {state.me.streak >= 2 && <span className="gra-hud__streak">🔥 {state.me.streak}</span>}
      {state.me.boost && <span className="gra-badge gra-badge--boost">❗ ×2</span>}
      {myTeam && (
        <span className="gra-hud__team">
          {myTeam.emoji} {myTeam.name} · #{myTeam.rank}
        </span>
      )}
      {state.shielded && <span title={t("Tarcza drużyny")}>🛡️</span>}
      <span className="gra-push" />
      <LangSwitch />
      {mode && (
        <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm" onClick={() => onMode(mode === "adventure" ? "list" : "adventure")}>
          {mode === "adventure" ? t("📋 Tryb listy") : t("🗺️ Tryb przygody")}
        </button>
      )}
      {onCheat && (
        <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm" onClick={onCheat}>
          {t("📜 Ściąga")}
        </button>
      )}
      <Clock state={state} base={base} />
    </header>
  );
}

function PrimerCard({ world, onStart, onClose, cta }: { world: WorldId; onStart?: () => void; onClose?: () => void; cta: string }) {
  const pack = usePack();
  const t = useT();
  const w = worldOf(pack, world)!;
  const p = pack.primers[world];
  return (
    <div className="gra-card gra-primer">
      <p className="gra-eyebrow">{t("Przypominajka · 30 sekund")}</p>
      <h2 className="gra-h2">
        {w.emoji} {w.name}
      </h2>
      <ul className="gra-facts">
        {p.facts.map((f, i) => (
          <li key={i}>
            <Rich text={f} />
          </li>
        ))}
      </ul>
      <CodeBlock code={p.example.code} lang={p.example.lang} />
      <div className="gra-row">
        {onClose && (
          <button type="button" className="gra-btn gra-btn--ghost" onClick={onClose}>
            {t("Zamknij")}
          </button>
        )}
        {onStart && (
          <button type="button" className="gra-btn gra-btn--primary gra-push" onClick={onStart} autoFocus>
            {cta}
          </button>
        )}
      </div>
    </div>
  );
}

function MapView({ worlds, onPick }: { worlds: MapWorld[]; onPick: (w: WorldId) => void }) {
  const pack = usePack();
  const t = useT();
  const masteryLabel = { green: t("opanowane"), yellow: t("po rewanżu"), red: t("do powtórki") } as const;
  return (
    <div className="gra-map">
      {worlds.map((p) => {
        const w = worldOf(pack, p.world)!;
        const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
        return (
          <button key={p.world} type="button" className={`gra-world ${p.unlocked ? "" : "is-locked"} ${p.complete ? "is-done" : ""}`} onClick={() => onPick(p.world)} disabled={!p.unlocked || p.total === 0}>
            <span className="gra-world__emoji">{p.unlocked ? w.emoji : "🔒"}</span>
            <span className="gra-world__name">
              {p.world === pack.bossWorld ? "" : `${p.world}. `}
              {w.name}
            </span>
            <span className="gra-world__tag">{p.total === 0 ? t("Wkrótce") : p.unlocked ? w.tagline : t("Zalicz 67% poprzedniego świata (six seven 🤷)")}</span>
            <span className="gra-bar">
              <span style={{ width: `${pct}%` }} />
            </span>
            <span className="gra-world__count">
              {p.done}/{p.total} {p.complete ? "✅" : ""}
            </span>
            {p.concepts.some((c) => c.mastery) && (
              <span className="gra-world__concepts">
                {p.concepts.map((c) => (
                  <span key={c.concept} className={`gra-concept gra-concept--${c.mastery ?? "none"}`} title={c.mastery ? masteryLabel[c.mastery] : t("jeszcze nie było")}>
                    {c.concept}
                  </span>
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function CardTray({ code, state, onToast, onPlayed }: { code: string; state: GameState; onToast: (t: string) => void; onPlayed: () => void }) {
  const t = useT();
  const [choosing, setChoosing] = useState<number | null>(null);
  const [busy, start] = useTransition();
  if (!state.cardsEnabled || !state.cards.length) return null;
  const play = (cardId: number, target?: number) =>
    start(async () => {
      const r = await playCard(code, cardId, target);
      onToast(r.ok ? r.message : r.error);
      setChoosing(null);
      onPlayed();
    });
  return (
    <div className="gra-tray">
      <span className="gra-eyebrow">{t("Karty drużyny")}</span>
      {state.cards.map((c) => (
        <div key={c.id} className="gra-cardchip">
          <button type="button" className="gra-cardchip__main" disabled={busy} onClick={() => (c.target === "enemy" ? setChoosing(choosing === c.id ? null : c.id) : play(c.id))} title={t(c.description)}>
            <span className="gra-cardchip__emoji">{c.emoji}</span>
            <span>
              <strong>{t(c.name)}</strong>
              <span className="gra-small gra-muted gra-block">
                <Rich text={t(c.description)} />
              </span>
            </span>
          </button>
          {choosing === c.id && (
            <div className="gra-targets">
              {state.targets.map((x) => (
                <button key={x.id} type="button" className="gra-btn gra-btn--sm" disabled={busy || x.cooldown > 0} onClick={() => play(c.id, x.id)}>
                  {x.emoji} {x.name}
                  {x.cooldown > 0 ? ` (${x.cooldown} s)` : ""}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Feed({ state }: { state: GameState }) {
  const t = useT();
  const { lang } = useLang();
  const pack = usePack();
  if (!state.feed.length) return null;
  // Wpisy są zapisane po polsku: szablony z polskiej paczki, nazwy z paczki w języku gracza.
  const pl = packMeta(pack.id);
  return (
    <aside className="gra-feed" aria-label={t("Co się dzieje")}>
      <p className="gra-eyebrow">{t("Na żywo")}</p>
      <ul>
        {state.feed.map((f) => (
          <li key={f.id} className={f.kind === "help" ? "is-help" : f.teamOnly ? "is-team" : ""}>
            <Rich text={translateFeed(f.message, lang, pl, pack)} />
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** Efekty kart chaosu u drużyny-celu. Wyłącznie kosmetyczne. */
function useEffectsClass(state: GameState | null, inBoss: boolean, skew: number): { cls: string; cookies: boolean; reversed: boolean } {
  const clientNow = useNow();
  if (!state || inBoss || !clientNow) return { cls: "", cookies: false, reversed: false };
  const now = clientNow - skew; // czas serwera: zegar komputera studenta może się spieszyć
  const active = new Set(state.effects.filter((e) => e.untilMs > now).map((e) => e.kind));
  return {
    cls: [active.has("comic") && "fx-comic", active.has("y1999") && "fx-1999", active.has("reverse") && "fx-reverse"].filter(Boolean).join(" "),
    cookies: active.has("cookies"),
    // Na mapie `row-reverse` zamienia sterowanie lewo/prawo.
    reversed: active.has("reverse"),
  };
}

function CookieBanner({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [dodged, setDodged] = useState(false);
  return (
    <div className="gra-cookies" role="dialog" aria-label={t("Baner cookies")}>
      <div className="gra-cookies__box">
        <p className="gra-h2">{t("🍪 Ta strona używa ciasteczek")}</p>
        <p>
          {t("Oraz")} <code className="gra-inline">z-index: 9999</code>{t(", czego właśnie doświadczasz. Pozdrowienia od rywali. 😈")}
        </p>
        <div className="gra-row">
          <button type="button" className="gra-btn gra-btn--primary" onClick={onClose}>
            {t("Akceptuję wszystko")}
          </button>
          <button type="button" className={`gra-btn ${dodged ? "" : "gra-cookies__dodge"}`} onMouseEnter={() => setDodged(true)} onClick={() => (dodged ? onClose() : setDodged(true))}>
            {t("Odrzuć")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ code, state }: { code: string; state: GameState }) {
  const pack = usePack();
  const t = useT();
  const [map, setMap] = useState<Awaited<ReturnType<typeof getMap>> | null>(null);
  useEffect(() => {
    void getMap(code).then(setMap);
  }, [code]);
  const myTeam = state.teams.find((x) => x.id === state.me.teamId);
  return (
    <div className="gra-stack">
      <div className="gra-card gra-center">
        <p className="gra-eyebrow">{t("Koniec gry")}</p>
        <h2 className="gra-h1">{myTeam?.rank === 1 ? t("🏆 Wasza drużyna wygrywa!") : t("Drużyna na miejscu #{rank}", { rank: myTeam?.rank ?? "?" })}</h2>
        <p className="gra-muted">
          {t("Twoje punkty:")} <strong>{state.me.points}</strong>. {t("Wyniki i nagrody są na rzutniku.")}
        </p>
      </div>
      <div className="gra-card">
        <h3 className="gra-h3">{t("Ranking drużyn")}</h3>
        <ol className="gra-ranking">
          {state.teams.map((x) => (
            <li key={x.id} className={x.id === state.me.teamId ? "is-me" : ""}>
              <span>
                {x.emoji} {x.name}
              </span>
              <strong>{x.score}</strong>
            </li>
          ))}
        </ol>
      </div>
      {map?.ok && (
        <div className="gra-card">
          <h3 className="gra-h3">{t("Twoja lista do powtórki")}</h3>
          {map.review.length === 0 ? (
            <p>{t("Nic na czerwono. Szacun. 🫡")}</p>
          ) : (
            <ul className="gra-why">
              {map.review.map((r) => (
                <li key={r.concept}>
                  <span className="gra-concept gra-concept--red">{r.concept}</span> ·{" "}
                  <a className="gra-link" href={`/s/${r.deck}#${r.index}`} target="_blank" rel="noreferrer">
                    {t("slajd")}
                  </a>{" "}
                  {pack.sandbox && (
                    <>
                      {" "}
                      ·{" "}
                      <a className="gra-link" href="/piaskownica" target="_blank" rel="noreferrer">
                        {t("piaskownica")}
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          <MapView worlds={map.worlds} onPick={() => undefined} />
        </div>
      )}
    </div>
  );
}

export function GameClient({ code, packId, lang }: { code: string; packId: string; lang: string }) {
  return (
    <PackProvider packId={packId} code={code} lang={lang}>
      <GameInner code={code} />
    </PackProvider>
  );
}

function GameInner({ code }: { code: string }) {
  const pack = usePack();
  const t = useT();
  const { state, lost, skew, base, refresh, chat } = usePolledState(code);
  const [view, setView] = useState<{ kind: "map" } | { kind: "primer"; world: WorldId } | { kind: "play"; world: WorldId }>({ kind: "map" });
  // Tryb przygodowy (mapa, questy) albo tryb listy (dotychczasowe światy z kolejką zadań).
  const [mode, setMode] = useState<"adventure" | "list">("adventure");
  useEffect(() => {
    // Klucz per gra: na komputerach w pracowni tryb listy z wcześniejszej gry nie może chować mapy w nowej.
    const timer = setTimeout(() => setMode(store.get(`gra-mode-${code}`) === "list" ? "list" : "adventure"), 0);
    return () => clearTimeout(timer);
  }, [code]);
  const switchMode = (m: "adventure" | "list") => {
    store.set(`gra-mode-${code}`, m);
    setMode(m);
  };
  const [worlds, setWorlds] = useState<MapWorld[] | null>(null);
  const [cheat, setCheat] = useState(false);
  const [toast, setToast] = useState("");
  const [cookiesClosedAt, setCookiesClosedAt] = useState(0);
  const [pin, setPin] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setPin(sessionStorage.getItem(`gra-pin-${code}`) ?? ""), 0);
    return () => clearTimeout(timer);
  }, [code]);

  const loadMap = useCallback(async () => {
    const r = await getMap(code);
    if (r.ok) setWorlds(r.worlds);
  }, [code]);
  useEffect(() => {
    if (view.kind !== "map") return;
    const timer = setTimeout(loadMap, 0);
    return () => clearTimeout(timer);
  }, [view, loadMap]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const [advRegion, setAdvRegion] = useState<WorldId>(1);
  const inBoss = mode === "list" ? view.kind === "play" && view.world === pack.bossWorld : advRegion === pack.bossWorld;
  const fx = useEffectsClass(state, inBoss, skew);
  const cookieEffect = state?.effects.find((e) => e.kind === "cookies");
  const showCookies = fx.cookies && cookieEffect !== undefined && cookieEffect.untilMs > cookiesClosedAt;

  if (lost)
    return (
      <div className="gra-shell">
        <div className="gra-card gra-center">
          <p>{t("Twoja sesja gracza wygasła albo prowadzący usunął Cię z gry.")}</p>
          <a className="gra-btn gra-btn--primary" href={`/gra/${code}`}>
            {t("Dołącz ponownie")}
          </a>
        </div>
      </div>
    );
  if (!state) return <div className="gra-shell gra-center gra-muted">{t("Łączę z grą…")}</div>;

  const world = mode === "list" && view.kind !== "map" ? view.world : null;
  return (
    <div className={`gra-shell ${fx.cls}`}>
      <Hud
        state={state}
        base={base}
        onCheat={world ? () => setCheat(true) : undefined}
        mode={state.status === "running" || state.status === "paused" ? mode : undefined}
        onMode={switchMode}
      />
      <div className="gra-body">
        <main className="gra-main">
          {state.status === "lobby" && (
            <div className="gra-card gra-center gra-stack">
              <div className="gra-rebus">⏳</div>
              <h2 className="gra-h2">{t("Czekamy na start")}</h2>
              <p className="gra-muted">{t("Prowadzący zaraz odpali grę. Twoja drużyna:")}</p>
              <ul className="gra-team-list">
                {state.teammates.map((p) => (
                  <li key={p.nickname}>
                    {p.emoji} {p.nickname}
                  </li>
                ))}
              </ul>
              <p className="gra-small gra-muted">{t("Zasada: każdy gra na swoim komputerze, a wynik drużyny to średnia punktów. Pomagajcie sobie na głos.")}</p>
              {state.lobby && <LobbyTeams code={code} lobby={state.lobby} myTeam={state.me.teamId} onDone={refresh} />}
            </div>
          )}
          {state.status === "finished" && <Summary code={code} state={state} />}
          {(state.status === "running" || state.status === "paused") && mode === "adventure" && (
            <Adventure
              code={code}
              me={{ id: state.me.id, emoji: state.me.emoji }}
              mates={state.nearby ?? []}
              reversed={fx.reversed}
              paused={state.status === "paused"}
              onRegion={setAdvRegion}
              onToast={setToast}
              onListMode={(w) => {
                switchMode("list");
                setView({ kind: "primer", world: w });
              }}
            />
          )}
          {(state.status === "running" || state.status === "paused") && mode === "list" && (
            <>
              {view.kind === "map" && (
                <>
                  <h1 className="gra-h1">{t("Wybierz świat")}</h1>
                  {worlds ? <MapView worlds={worlds} onPick={(w) => setView({ kind: "primer", world: w })} /> : <p className="gra-muted">{t("Ładuję mapę…")}</p>}
                </>
              )}
              {view.kind === "primer" && <PrimerCard world={view.world} cta={t("Jedziemy! →")} onStart={() => setView({ kind: "play", world: view.world })} onClose={() => setView({ kind: "map" })} />}
              {view.kind === "play" && <TaskRunner key={view.world} code={code} world={view.world} onExit={() => setView({ kind: "map" })} onToast={setToast} />}
            </>
          )}
        </main>
        <div className="gra-side">
          <Feed state={state} />
          <Chat code={code} me={state.me.id} messages={chat} enabled={state.chatEnabled} muted={state.muted} onSent={refresh} onToast={setToast} />
        </div>
      </div>
      <CardTray code={code} state={state} onToast={setToast} onPlayed={refresh} />
      {state.status === "paused" && (
        <div className="gra-overlay">
          <div className="gra-card gra-center">
            <div className="gra-rebus">✋</div>
            <h2 className="gra-h2">{t("Pauza")}</h2>
            <p>{t("Ręce od klawiatury, słuchamy prowadzącego.")}</p>
          </div>
        </div>
      )}
      {cheat && world && (
        <div className="gra-overlay" onClick={() => setCheat(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <PrimerCard world={world} cta="" onClose={() => setCheat(false)} />
          </div>
        </div>
      )}
      {pin && (
        <div className="gra-overlay">
          <div className="gra-card gra-center gra-stack">
            <p>{t("Jesteś w grze! Twój PIN do powrotu, gdy zamkniesz przeglądarkę:")}</p>
            <p className="gra-pin">{pin}</p>
            <p className="gra-small gra-muted">{t("Zapisz go albo zrób zdjęcie. Nikomu nie podawaj, to Twój klucz do punktów.")}</p>
            <button
              type="button"
              className="gra-btn gra-btn--primary"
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
      {showCookies && <CookieBanner onClose={() => setCookiesClosedAt(cookieEffect!.untilMs + 1)} />}
      {toast && (
        <div className="gra-toast" role="status">
          {t(toast)}
        </div>
      )}
    </div>
  );
}

/** Lobby: przejście do innej drużyny albo założenie nowej (przed startem gry). */
function LobbyTeams({ code, lobby, myTeam, onDone }: { code: string; lobby: NonNullable<GameState["lobby"]>; myTeam: number; onDone: () => void }) {
  const t = useT();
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
    <details className="gra-lobbyteams">
      <summary>{t("Zmień drużynę")}</summary>
      <TeamPicker teams={lobby.teams} maxTeamSize={lobby.maxTeamSize} canCreate={lobby.canCreate} teamId={myTeam} current={myTeam} onPick={(id) => id !== myTeam && go({ teamId: id })} newTeam={newTeam} onNewTeam={setNewTeam} />
      {newTeam && (
        <button type="button" className="gra-btn gra-btn--primary" disabled={busy || newTeam.name.trim().length < 2} onClick={() => go({ newTeam })}>
          {busy ? t("Zapisuję…") : t("Załóż i przejdź")}
        </button>
      )}
      {error && <p className="gra-error">{t(error)}</p>}
    </details>
  );
}
