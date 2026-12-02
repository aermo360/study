"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { autoHome, autoOpen, autoProgress, autoPublish, autoReset, autoSave } from "@/app/gra/auto-actions";
import type { AutoBackend, OpenedAuto } from "@/lib/auto/api-types";
import { AutoWorkspace } from "./AutoWorkspace";

type Home = Extract<Awaited<ReturnType<typeof autoHome>>, { ok: true }>["home"];

const KIND: Record<string, string> = { brief: "Brief → scenariusz", fix: "Napraw scenariusz" };
/** Komunikat o stanie sesji gry (running: brak komunikatu). */
const STATUS: Record<string, string> = {
  lobby: "Czekamy na start prowadzącego",
  running: "",
  paused: "Pauza: słuchamy prowadzącego",
  finished: "Zajęcia zakończone, wyniki zapisane",
};

export function gameAutoBackend(code: string, player = ""): AutoBackend {
  return {
    localKey: `${code}:${player}`,
    open: (id) => autoOpen(code, id),
    save: (id, revision, draft) => autoSave(code, id, revision, draft),
    publish: (id, draft, meta) => autoPublish(code, id, draft, meta),
    reset: (id) => autoReset(code, id),
    progress: (id, draft) => autoProgress(code, id, draft),
  };
}

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

/** Klient symulatora automatyzacji w grze: lista zadań i obszar roboczy wybranego zadania (stan widoku w adresie #s=…). Tylko po polsku. */
export function AutoClient({ code }: { code: string }) {
  const [home, setHome] = useState<Home | null>(null);
  const [opened, setOpened] = useState<OpenedAuto | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<{ status: string; rev: number } | null>(null);
  const backend = useMemo(() => gameAutoBackend(code, home?.nickname ?? ""), [code, home?.nickname]);

  const loadHome = useCallback(async () => {
    const r = await autoHome(code);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await autoOpen(code, id);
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
        const res = await fetch(`/api/gra/${code}/automatyzacje`, { cache: "no-store" });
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

  // Obszar roboczy dopiero z listą zadań (nick gracza jest częścią klucza kopii lokalnej).
  if (opened && home) {
    return (
      <>
        {STATUS[status] && (
          <div className="gtm-root auto-root" style={{ minHeight: 0 }}>
            <div className="gtm-msg" style={{ margin: 0, borderRadius: 0 }}>
              {STATUS[status]}
            </div>
          </div>
        )}
        <AutoWorkspace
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
    <div className="gtm-root auto-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">Automatyzacje z AI · to nie jest prawdziwy Make ani Gemini. Aplikacje i model AI są symulowane.</span>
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
            {home.emoji} {home.nickname} · Każde zadanie zapisuje się samo. Testuj przyciskiem „Uruchom raz”, włączaj scenariusz, gdy wszystko działa: włączenie daje ocenę.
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
                  {KIND[s.kind] ?? s.kind}
                </span>
                <h3>{s.title}</h3>
                <p>{s.lead}</p>
                <p className="gtm-small">
                  ok. {s.minutes} min · {s.status === "new" ? "Nie zaczęte" : s.status === "draft" ? "W trakcie" : s.pct !== null ? `Ocena ${s.pct}% · ${s.points ?? 0}/${s.maxPoints} pkt` : "Włączone"}
                </p>
              </a>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
