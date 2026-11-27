"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { gtmHome, gtmOpen, gtmPublish, gtmReset, gtmSave } from "@/app/gra/gtm-actions";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import { GtmWorkspace } from "./GtmWorkspace";

type Home = Extract<Awaited<ReturnType<typeof gtmHome>>, { ok: true }>["home"];

const KIND: Record<string, string> = { brief: "Wdrożenie", fix: "Napraw kontener", utm: "Linki UTM" };
const STATUS: Record<string, string> = { lobby: "Czekamy na start prowadzącego", running: "", paused: "Pauza: słuchamy prowadzącego", finished: "Zajęcia zakończone, wyniki zapisane" };

export function gameGtmBackend(code: string, player = ""): GtmBackend {
  return {
    localKey: `${code}:${player}`,
    open: (id) => gtmOpen(code, id),
    save: (id, revision, draft) => gtmSave(code, id, revision, draft),
    publish: (id, draft, meta) => gtmPublish(code, id, draft, meta),
    reset: (id) => gtmReset(code, id),
  };
}

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

/** Klient Menedżera tagów w grze: lista zadań i obszar roboczy wybranego zadania (stan widoku w adresie #s=…). */
export function GtmClient({ code }: { code: string }) {
  const [home, setHome] = useState<Home | null>(null);
  const [opened, setOpened] = useState<OpenedGtm | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<{ status: string; rev: number } | null>(null);
  const backend = useMemo(() => gameGtmBackend(code, home?.nickname ?? ""), [code, home?.nickname]);

  const loadHome = useCallback(async () => {
    const r = await gtmHome(code);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await gtmOpen(code, id);
      if (r.ok) setOpened(r.opened);
      else {
        setError(r.error);
        setOpened(null);
      }
    },
    [code],
  );

  useEffect(() => {
    const sync = () => void open(hashScenario());
    const t = setTimeout(() => {
      void loadHome();
      sync();
    }, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, [loadHome, open]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/gra/${code}/tagi`, { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { status: string; rev: number };
        if (!stop) setState((old) => (old && old.status === j.status && old.rev === j.rev ? old : { status: j.status, rev: j.rev }));
      } catch {
        /* sieć: spróbujemy za chwilę */
      }
    };
    void tick();
    const t = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [code]);

  useEffect(() => {
    if (state) {
      const t = setTimeout(() => void loadHome(), 0);
      return () => clearTimeout(t);
    }
  }, [state, loadHome]);

  const status = state?.status ?? home?.status ?? "running";

  // Obszar roboczy dopiero z listą zadań (nick gracza jest częścią klucza kopii lokalnej).
  if (opened && home) {
    return (
      <>
        {STATUS[status] && <div className="gtm-root" style={{ minHeight: 0 }}><div className="gtm-msg" style={{ margin: 0, borderRadius: 0 }}>{STATUS[status]}</div></div>}
        <GtmWorkspace
          key={opened.scenario.id}
          backend={backend}
          opened={opened}
          onBack={() => {
            history.pushState(null, "", window.location.pathname);
            setOpened(null);
            void loadHome();
          }}
          onChanged={() => void loadHome()}
        />
      </>
    );
  }

  return (
    <div className="gtm-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">Menedżer tagów · to nie jest prawdziwy Google Tag Manager. Strony i piksele są symulowane.</span>
      </div>
      {STATUS[status] && <div className="gtm-msg">{STATUS[status]}</div>}
      {error && (
        <div className="gtm-msg gtm-msg--error" role="alert">
          {error}
          <button type="button" onClick={() => setError("")}>
            OK
          </button>
        </div>
      )}
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>Twoje zadania</h1>
        {home && (
          <p className="gtm-muted">
            {home.emoji} {home.nickname} · Każde zadanie zapisuje się samo. Testuj w podglądzie, publikuj („Prześlij”), gdy wszystko działa: publikacja daje ocenę.
          </p>
        )}
        {!home ? (
          <p className="gtm-muted">Wczytywanie…</p>
        ) : home.scenarios.length === 0 ? (
          <p className="gtm-muted">Prowadzący nie wybrał jeszcze zadań.</p>
        ) : (
          <div className="gtm-home__grid">
            {home.scenarios.map((s) => (
              <a key={s.id} className="gtm-home__card" href={`#s=${s.id}`}>
                <span className="gtm-badge" style={{ marginLeft: 0, alignSelf: "flex-start" }}>
                  {KIND[s.kind]}
                </span>
                <h3>{s.title}</h3>
                <p>{s.lead}</p>
                <p className="gtm-small">
                  ok. {s.minutes} min · {s.status === "new" ? "Nie zaczęte" : s.status === "draft" ? "W trakcie" : s.pct !== null ? `Ocena ${s.pct}% · ${s.points}/${s.maxPoints} pkt` : "Opublikowane"}
                </p>
              </a>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
