"use client";

/** Klient „Detektywa z mapą cieplną”: lista spraw (rundy odblokowuje prowadzący) i widok otwartej sprawy (stan widoku w adresie #r=…). Tylko po polsku. */
import { useCallback, useEffect, useState } from "react";
import { clHome, clOpen, type ClHome, type ClOpened } from "@/app/gra/clarity-actions";
import { NETWORK_ERROR } from "@/lib/abtest/text";
import { RoundView } from "./RoundView";

const offline = () => ({ ok: false as const, error: NETWORK_ERROR });

const STATUS: Record<string, string> = {
  lobby: "Czekamy na start prowadzącego",
  running: "",
  paused: "Pauza: słuchamy prowadzącego",
  finished: "Zajęcia zakończone, wyniki zapisane",
};

function hashRound(): string | null {
  const m = /[#&]r=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

export function ClarityClient({ code }: { code: string }) {
  const [home, setHome] = useState<ClHome | null>(null);
  const [opened, setOpened] = useState<ClOpened | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<{ status: string; rev: number } | null>(null);

  const loadHome = useCallback(async () => {
    const r = await clHome(code).catch(offline);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await clOpen(code, id).catch(offline);
      if (r.ok) {
        setOpened(r.opened);
        window.scrollTo({ top: 0 });
      } else {
        setError(r.error);
        setOpened(null);
      }
    },
    [code],
  );

  useEffect(() => {
    const sync = () => void open(hashRound());
    const timer = setTimeout(() => {
      void loadHome();
      sync();
    }, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", sync);
    };
  }, [loadHome, open]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/gra/${code}/detektyw`, { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { status: string; rev: number };
        if (!stop) setState((old) => (old && old.status === j.status && old.rev === j.rev ? old : { status: j.status, rev: j.rev }));
      } catch {
        /* sieć: spróbujemy za chwilę */
      }
    };
    void tick();
    const timer = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [code]);

  useEffect(() => {
    if (state) {
      const timer = setTimeout(() => void loadHome(), 0);
      return () => clearTimeout(timer);
    }
  }, [state, loadHome]);

  const status = state?.status ?? home?.status ?? "running";

  return (
    <div className="cl-root">
      <header className="cl-head">
        <span className="cl-head__logo" aria-hidden>
          🔎
        </span>
        <span className="cl-head__name">Detektyw z mapą cieplną</span>
        {home && (
          <span className="cl-head__me">
            {home.emoji} {home.nickname} · <b>{home.total} pkt</b>
          </span>
        )}
      </header>
      {STATUS[status] && <div className="cl-msg">{STATUS[status]}</div>}
      {error && (
        <div className="cl-msg cl-msg--error" role="alert">
          {error}
          <button type="button" onClick={() => setError("")}>
            OK
          </button>
        </div>
      )}
      {opened ? (
        <RoundView
          key={opened.round.id}
          code={code}
          opened={opened}
          onChange={(o) => {
            setOpened(o);
            if (o.state.result) void loadHome();
          }}
          onError={setError}
          onBack={() => {
            history.pushState(null, "", window.location.pathname);
            setOpened(null);
            void loadHome();
          }}
        />
      ) : (
        <main className="cl-home">
          <p className="cl-learn">Symulacja do nauki: sklep Lumi i liczby są wymyślone, a panel tylko przypomina narzędzia takie jak Microsoft Clarity.</p>
          <h1>Sprawy do rozwiązania</h1>
          <p className="cl-muted">
            W każdej sprawie oglądasz mapę kliknięć, mapę przewijania, sygnały frustracji, nagrania sesji i lejek. Potem stawiasz diagnozę, wybierasz hipotezę i zmianę do testu A/B. Prowadzący otwiera kolejne sprawy po omówieniu.
          </p>
          {!home ? (
            <p className="cl-muted">Wczytywanie…</p>
          ) : (
            <div className="cl-home__grid">
              {home.rounds.map((r) =>
                r.open ? (
                  <a key={r.id} className={`cl-roundcard is-${r.status}`} href={`#r=${r.id}`}>
                    <span className="cl-chip">Sprawa {r.n}</span>
                    <h3>{r.title}</h3>
                    <p>{r.lesson || r.page}</p>
                    <p className="cl-small">{r.status === "done" ? `✓ ${r.points}/${r.max} pkt` : r.status === "playing" ? "W trakcie" : "Nowa"}</p>
                  </a>
                ) : (
                  <div key={r.id} className="cl-roundcard is-locked" aria-disabled>
                    <span className="cl-chip">Sprawa {r.n}</span>
                    <h3>🔒 Wkrótce</h3>
                    <p>Otworzy ją prowadzący.</p>
                  </div>
                ),
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
