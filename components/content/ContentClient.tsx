"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  contentHome,
  contentOpen,
  contentProgress,
  contentPublish,
  contentReset,
  contentSave,
} from "@/app/gra/content-actions";
import type { ContentBackend, OpenedContent } from "@/lib/content/api-types";
import { ContentWorkspace } from "./ContentWorkspace";

type Home = Extract<
  Awaited<ReturnType<typeof contentHome>>,
  { ok: true }
>["home"];

const KIND: Record<string, string> = {
  keywords: "Frazy i intencje",
  page: "Podstrona",
  article: "Brief i artykuł",
  decide: "Decyzje na kartach",
  snippets: "Wyniki w Google",
  upload: "Pomelli i pliki",
};
/** Bloki dnia: te same nazwy co na mapie dnia w prezentacji. */
const BLOCKS: Record<number, string> = {
  1: "Blok 1 · Treści, które przyciągają",
  2: "Blok 2 · Gdzie szukają klienci: Google",
  3: "Blok 3 · Strona, którą się czyta",
  4: "Blok 4 · Zaufanie, lokalnie i pomiar",
};
/** Komunikat o stanie sesji gry (running: brak komunikatu). */
const STATUS: Record<string, string> = {
  lobby: "Czekamy na start prowadzącego",
  running: "",
  paused: "Pauza: słuchamy prowadzącego",
  finished: "Zajęcia zakończone, wyniki zapisane",
};

export function gameContentBackend(code: string, player = ""): ContentBackend {
  return {
    localKey: `${code}:${player}`,
    open: (id) => contentOpen(code, id),
    save: (id, revision, draft) => contentSave(code, id, revision, draft),
    publish: (id, draft, meta) => contentPublish(code, id, draft, meta),
    reset: (id) => contentReset(code, id),
    progress: (id, draft) => contentProgress(code, id, draft),
    upload: async (id, file, name) => {
      const form = new FormData();
      form.set("scenario", id);
      form.set("file", file, name);
      try {
        const r = await fetch(`/gra/${encodeURIComponent(code)}/plik`, { method: "POST", body: form });
        const j = (await r.json().catch(() => null)) as { ok: true; id: string } | { ok: false; error: string } | null;
        return j ?? { ok: false, error: r.status === 413 ? "Plik jest za duży." : "Nie udało się wgrać pliku." };
      } catch {
        return { ok: false, error: "Brak połączenia z serwerem: spróbuj za chwilę.", offline: true };
      }
    },
    fileUrl: (fileId) => (fileId.startsWith("wzor-") || fileId.startsWith("local-") ? null : `/gra/${encodeURIComponent(code)}/plik/${fileId}`),
  };
}

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

/** Klient symulatora SEO i treści w grze: lista zadań i obszar roboczy wybranego zadania (stan widoku w adresie #s=…). Tylko po polsku. */
export function ContentClient({ code }: { code: string }) {
  const [home, setHome] = useState<Home | null>(null);
  const [opened, setOpened] = useState<OpenedContent | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<{ status: string; rev: number } | null>(
    null,
  );
  const backend = useMemo(
    () => gameContentBackend(code, home?.nickname ?? ""),
    [code, home?.nickname],
  );

  const loadHome = useCallback(async () => {
    const r = await contentHome(code);
    if (r.ok) setHome(r.home);
    else setError(r.error);
  }, [code]);

  const open = useCallback(
    async (id: string | null) => {
      if (!id) return setOpened(null);
      const r = await contentOpen(code, id);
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
        const res = await fetch(`/api/gra/${code}/tresci`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const j = (await res.json()) as { status: string; rev: number };
        if (!stop)
          setState((old) =>
            old && old.status === j.status && old.rev === j.rev
              ? old
              : { status: j.status, rev: j.rev },
          );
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
          <div className="gtm-root ct-root" style={{ minHeight: 0 }}>
            <div className="gtm-msg" style={{ margin: 0, borderRadius: 0 }}>
              {STATUS[status]}
            </div>
          </div>
        )}
        <ContentWorkspace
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
    <div className="gtm-root ct-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">
          SEO i treści · to nie jest prawdziwe Google ani prawdziwa strona.
          Wyniki wyszukiwania i dane fraz są symulowane.
        </span>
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
            {home.emoji} {home.nickname} · Każde zadanie zapisuje się samo.
            Audyt liczy się na żywo, a „Oddaj do oceny” daje punkty: każde
            kolejne oddanie obniża je o 10%.
          </p>
        )}
        {!home ? (
          <p className="gtm-muted">Wczytywanie…</p>
        ) : home.scenarios.length === 0 ? (
          <p className="gtm-muted">Prowadzący nie wybrał jeszcze zadań.</p>
        ) : (
          [...new Set(home.scenarios.map((s) => s.block ?? 0))].map((b) => (
            <section key={b} className="ct-home-block">
              <h2 className="ct-home-block__title">
                {BLOCKS[b] ?? "Pozostałe zadania"}
              </h2>
              <div className="gtm-home__grid">
                {home.scenarios
                  .filter((s) => (s.block ?? 0) === b)
                  .map((s) => (
                    <a
                      key={s.id}
                      className={`gtm-home__card${s.extra ? " ct-home-card--extra" : ""}`}
                      href={`#s=${s.id}`}
                    >
                      <span
                        className="gtm-badge"
                        style={{ marginLeft: 0, alignSelf: "flex-start" }}
                      >
                        {s.block
                          ? s.extra
                            ? `Dla szybszych · ${KIND[s.kind] ?? s.kind}`
                            : `${s.label ?? `Ćwiczenie ${s.block}`} · ${KIND[s.kind] ?? s.kind}`
                          : (KIND[s.kind] ?? s.kind)}
                      </span>
                      <h3>{s.title}</h3>
                      <p>{s.lead}</p>
                      <p className="gtm-small">
                        ok. {s.minutes} min ·{" "}
                        {s.status === "new"
                          ? "Nie zaczęte"
                          : s.status === "draft"
                            ? "W trakcie"
                            : s.pct !== null
                              ? `Ocena ${s.pct}% · ${s.points ?? 0}/${s.maxPoints} pkt`
                              : "Oddane"}
                      </p>
                    </a>
                  ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
