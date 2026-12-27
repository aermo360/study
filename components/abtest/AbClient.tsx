"use client";

/** Klient „Wyścigu wariantów”: lista rund (odblokowuje je prowadzący) i widok otwartej rundy (stan widoku w adresie #r=…). Tylko po polsku. */
import { useCallback, useEffect, useState } from "react";
import { abHome, abOpen, type AbHome, type AbOpened } from "@/app/gra/abtest-actions";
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

export function AbClient({ code }: { code: string }) {
  const [home, setHome] = useState<AbHome | null>(null);
  const [opened, setOpened] = useState<AbOpened | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<{ status: string; rev: number } | null>(null);

  const loadHome = useCallback(async () => {
    const r = await abHome(code).catch(offline);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await abOpen(code, id).catch(offline);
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
        const res = await fetch(`/api/gra/${code}/wyscig`, { cache: "no-store" });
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
    <div className="ab-root">
      <header className="ab-head">
        <span className="ab-head__logo" aria-hidden>
          A|B
        </span>
        <span className="ab-head__name">Wyścig wariantów</span>
        {home && (
          <span className="ab-head__me">
            {home.emoji} {home.nickname} · <b>{home.total} pkt</b>
          </span>
        )}
      </header>
      {STATUS[status] && <div className="ab-msg">{STATUS[status]}</div>}
      {error && (
        <div className="ab-msg ab-msg--error" role="alert">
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
          ended={status === "finished"}
          onBack={() => {
            history.pushState(null, "", window.location.pathname);
            setOpened(null);
            void loadHome();
          }}
        />
      ) : (
        <main className="ab-home">
          <p className="ab-learn">Symulacja do nauki: marka Lumi i liczby są wymyślone, ale zachowują się jak prawdziwe dane z testów (losowy szum, mała próba, segmenty).</p>
          <h1>Rundy</h1>
          <p className="ab-muted">W każdej rundzie najpierw typujesz na oko, potem patrzysz na dane i decydujesz. Prowadzący otwiera kolejne rundy po omówieniu.</p>
          {!home ? (
            <p className="ab-muted">Wczytywanie…</p>
          ) : (
            <div className="ab-home__grid">
              {home.rounds.map((r) =>
                r.open ? (
                  <a key={r.id} className={`ab-roundcard is-${r.status}`} href={`#r=${r.id}`}>
                    <span className="ab-chip">Runda {r.n}</span>
                    <h3>{r.title}</h3>
                    {r.lesson && <p>{r.lesson}</p>}
                    <p className="ab-small">{r.status === "done" ? `✓ ${r.points}/${r.max} pkt` : r.status === "playing" ? "W trakcie" : "Nowa"}</p>
                  </a>
                ) : (
                  <div key={r.id} className="ab-roundcard is-locked" aria-disabled>
                    <span className="ab-chip">Runda {r.n}</span>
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
