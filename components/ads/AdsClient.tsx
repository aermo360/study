"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adsHome, openScenario, type AdsHome, type OpenedScenario } from "@/app/gra/ads-actions";
import { gameBackend } from "./backend";
import { GoogleWorkspace } from "./google/GoogleWorkspace";
import { MetaWorkspace } from "./meta/MetaWorkspace";
import { TikTokWorkspace } from "./tiktok/TikTokWorkspace";
import { Icon } from "./ui";

const KIND: Record<string, string> = { brief: "Brief → kampania", fix: "Napraw konto", rounds: "Rundy optymalizacji" };
const PLATFORM: Record<string, string> = { meta: "Meta", tiktok: "TikTok", google: "Google Ads", reddit: "Reddit" };
const STATUS: Record<string, string> = { lobby: "Czekamy na start prowadzącego", running: "", paused: "Pauza: słuchamy prowadzącego", finished: "Zajęcia zakończone, wyniki zapisane" };

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

/** Klient symulatora: lista zadań i menedżer reklam wybranego scenariusza. Stan widoku w adresie (#s=…). */
export function AdsClient({ code }: { code: string }) {
  const [home, setHome] = useState<AdsHome | null>(null);
  const [opened, setOpened] = useState<OpenedScenario | null>(null);
  const [error, setError] = useState("");
  const backend = useMemo(() => gameBackend(code), [code]);
  const [state, setState] = useState<{ status: string; rev: number } | null>(null);

  const loadHome = useCallback(async () => {
    const r = await adsHome(code);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await openScenario(code, id);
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

  // Lekki polling: zegar zajęć i wersja ustawień prowadzącego (wstrzymany w ukrytej karcie).
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/gra/${code}/reklamy`, { cache: "no-store" });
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

  // Zmiana ustawień prowadzącego (scenariusze, tempo) albo statusu: odśwież listę.
  useEffect(() => {
    if (state) {
      const t = setTimeout(() => void loadHome(), 0);
      return () => clearTimeout(t);
    }
  }, [state, loadHome]);

  const status = state?.status ?? home?.status ?? "running";

  return (
    <div className="ads-root">
      <div className="ads-ribbon" role="note">
        <strong>Symulator do nauki</strong> · to nie jest prawdziwy menedżer reklam ani produkt Meta, TikToka czy Google. Budżety są wirtualne. Stan interfejsu: listopad 2026.
      </div>
      {STATUS[status] && <div className={`ads-banner ads-banner--${status === "finished" ? "info" : "warn"}`}>{STATUS[status]}</div>}
      {error && (
        <div className="ads-banner ads-banner--error" role="alert">
          {error}
          <button type="button" className="ads-iconbtn" aria-label="Zamknij" onClick={() => setError("")}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {opened ? (
        opened.scenario.platform !== "reddit" ? (
          (() => {
            const Workspace = { meta: MetaWorkspace, tiktok: TikTokWorkspace, google: GoogleWorkspace }[opened.scenario.platform];
            return (
              <Workspace
                key={opened.scenario.id}
                backend={backend}
                opened={opened}
                rev={state?.rev ?? 0}
                onBack={() => {
                  history.pushState(null, "", window.location.pathname);
                  setOpened(null);
                  void loadHome();
                }}
                onChanged={() => void loadHome()}
              />
            );
          })()
        ) : (
          <p className="ads-page">Ta platforma będzie dostępna wkrótce.</p>
        )
      ) : (
        <main className="ads-home">
          <header className="ads-home__head">
            <h1>Symulator kampanii</h1>
            {home && (
              <p>
                {home.emoji} {home.nickname} · Twoje zadania na dziś. Każde zadanie zapisuje się samo, możesz wracać.
              </p>
            )}
          </header>
          {!home ? (
            <p className="ads-muted">Wczytywanie…</p>
          ) : home.scenarios.length === 0 ? (
            <p className="ads-muted">Prowadzący nie wybrał jeszcze zadań.</p>
          ) : (
            <ol className="ads-cards">
              {home.scenarios.map((sc) => (
                <li key={sc.id}>
                  <a className="ads-scenario" href={`#s=${sc.id}`}>
                    <span className={`ads-pill ads-pill--${sc.kind}`}>{KIND[sc.kind]}</span>
                    <span className={`ads-scenario__platform ads-scenario__platform--${sc.platform}`}>{PLATFORM[sc.platform] ?? sc.platform}</span>
                    <strong>{sc.title}</strong>
                    <span>{sc.lead}</span>
                    <span className="ads-scenario__foot">
                      <span>ok. {sc.minutes} min</span>
                      <span>{sc.state === "new" ? "Nie zaczęte" : sc.state === "draft" ? "W trakcie" : sc.pct !== null ? `Ocena ${sc.pct}% · ${sc.points}/${sc.maxPoints} pkt` : "Opublikowane"}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </main>
      )}
    </div>
  );
}
