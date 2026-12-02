"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { autoSandboxOpen, autoSandboxProgress, autoSandboxPublish, autoSandboxReference, type AutoSandboxState } from "@/app/symulator/auto-actions";
import type { AutoBackend, OpenedAuto } from "@/lib/auto/api-types";
import type { AutoScenarioSummary } from "@/lib/auto/scenario-types";
import { AutoWorkspace } from "./AutoWorkspace";

const KEY = (id: string) => `study-auto-sandbox:${id}`;
const mem = new Map<string, string>();

export function loadAuto(id: string): AutoSandboxState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY(id));
  } catch {
    raw = mem.get(id) ?? null;
  }
  try {
    const v = raw ? (JSON.parse(raw) as AutoSandboxState) : null;
    return v ?? { draft: null, versions: [], publishes: 0 };
  } catch {
    return { draft: null, versions: [], publishes: 0 };
  }
}

function storeAuto(id: string, st: AutoSandboxState) {
  const raw = JSON.stringify(st);
  try {
    localStorage.setItem(KEY(id), raw);
  } catch {
    mem.set(id, raw);
  }
}

function clearAuto(id?: string) {
  try {
    if (id) localStorage.removeItem(KEY(id));
    else for (const k of Object.keys(localStorage)) if (k.startsWith("study-auto-sandbox:")) localStorage.removeItem(k);
  } catch {
    if (id) mem.delete(id);
    else mem.clear();
  }
}

/** Backend piaskownicy: zapis w przeglądarce, ocena bezstanowo na serwerze. */
export function sandboxAutoBackend(): AutoBackend {
  return {
    local: true,
    open: (id) => autoSandboxOpen(id, loadAuto(id)),
    progress: (id, draft) => autoSandboxProgress(id, draft),
    save: async (id, revision, draft) => {
      storeAuto(id, { ...loadAuto(id), draft });
      return { ok: true, revision: revision + 1 };
    },
    publish: async (id, draft, meta) => {
      const st = loadAuto(id);
      const r = await autoSandboxPublish(id, draft, meta, st.publishes, st.versions.at(-1)?.n ?? 0);
      if (!r.ok) return r;
      const v = r.versions[0];
      const versions = [...st.versions, { ...v, doc: draft }];
      storeAuto(id, { draft, versions, publishes: r.publishes });
      return { ...r, versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })) };
    },
    reset: async (id) => {
      clearAuto(id);
      return autoSandboxOpen(id, null);
    },
  };
}

const KIND: Record<string, string> = { brief: "Brief → scenariusz", fix: "Napraw scenariusz" };

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

export function AutoSandbox({ scenarios }: { scenarios: AutoScenarioSummary[] }) {
  const backend = useMemo(() => sandboxAutoBackend(), []);
  const [opened, setOpened] = useState<OpenedAuto | null>(null);
  const [mount, setMount] = useState(0);
  const [error, setError] = useState("");
  const [states, setStates] = useState<Record<string, string>>({});

  const refresh = useCallback(
    () =>
      setStates(
        Object.fromEntries(
          scenarios.map((s) => {
            const st = loadAuto(s.id);
            return [s.id, st.versions.length ? `Włączony (${st.versions.length})` : st.draft ? "W trakcie" : "Nie zaczęte"];
          }),
        ),
      ),
    [scenarios],
  );

  const open = useCallback(async (id: string | null) => {
    if (!id) return setOpened(null);
    const r = await autoSandboxOpen(id, loadAuto(id));
    if (r.ok) {
      setOpened(r.opened);
      setMount((m) => m + 1);
    } else setError(r.error);
  }, []);

  useEffect(() => {
    const sync = () => {
      refresh();
      void open(hashScenario());
    };
    const t = setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, [open, refresh]);

  const back = () => {
    history.pushState(null, "", window.location.pathname);
    setOpened(null);
    refresh();
  };

  if (opened) {
    return (
      <AutoWorkspace
        key={`${opened.scenario.id}:${mount}`}
        backend={backend}
        opened={opened}
        onBack={back}
        onChanged={refresh}
        extra={
          <>
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Wczytać wzorcowe rozwiązanie? Bieżący scenariusz zostanie zastąpiony.")) return;
                const r = await autoSandboxReference(opened.scenario.id);
                if (!r.ok) return setError(r.error);
                storeAuto(opened.scenario.id, { ...loadAuto(opened.scenario.id), draft: r.draft });
                await open(opened.scenario.id);
              }}
            >
              Wzorcowe rozwiązanie
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Wyczyścić to zadanie? Scenariusz i wersje wrócą do stanu początkowego.")) return;
                clearAuto(opened.scenario.id);
                await open(opened.scenario.id);
              }}
            >
              Wyczyść
            </button>
          </>
        }
      />
    );
  }

  return (
    <div className="gtm-root auto-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">Automatyzacje z AI · piaskownica prowadzącego (bez gry i punktów, stan w tej przeglądarce)</span>
        <a href="/symulator">Symulator kampanii</a>
        <a href="/symulator/tagi">Menedżer tagów</a>
        <a href="/panel">Panel</a>
      </div>
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>Symulator automatyzacji z AI</h1>
        <p className="gtm-muted">
          Scenariusze w stylu Make: formularz, model Gemini, router, arkusze, Slack i Gmail. Model AI jest symulowany (bez prawdziwego API), ale reaguje na prompt jak prawdziwy: listę kategorii,
          temperaturę, przykłady i ochronę przed poleceniami w treści. Na zajęciach zadania uruchamiasz w zakładce „Gra” (paczka „Automatyzacje z AI”).
        </p>
        {error && (
          <div className="gtm-msg gtm-msg--error">
            {error}
            <button type="button" onClick={() => setError("")}>
              OK
            </button>
          </div>
        )}
        <div className="gtm-home__grid">
          {scenarios.map((s) => (
            <a key={s.id} className="gtm-home__card" href={`#s=${s.id}`}>
              <span className="gtm-badge" style={{ marginLeft: 0, alignSelf: "flex-start" }}>
                {KIND[s.kind]}
              </span>
              <h3>{s.title}</h3>
              <p>{s.lead}</p>
              <p className="gtm-small">
                ok. {s.minutes} min · {states[s.id] ?? "Nie zaczęte"}
              </p>
            </a>
          ))}
        </div>
        <p style={{ marginTop: 24 }}>
          <button
            type="button"
            className="gtm-btn"
            onClick={() => {
              if (!confirm("Wyczyścić całą piaskownicę automatyzacji?")) return;
              clearAuto();
              refresh();
            }}
          >
            Wyczyść całą piaskownicę
          </button>
        </p>
      </main>
    </div>
  );
}
