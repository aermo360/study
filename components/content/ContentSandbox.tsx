"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { contentSandboxOpen, contentSandboxProgress, contentSandboxPublish, contentSandboxReference, type ContentSandboxState } from "@/app/symulator/content-actions";
import type { ContentBackend, OpenedContent } from "@/lib/content/api-types";
import type { ContentScenarioSummary } from "@/lib/content/scenarios";
import { ContentWorkspace } from "./ContentWorkspace";

const KEY = (id: string) => `study-content-sandbox:${id}`;
const mem = new Map<string, string>();

export function loadContent(id: string): ContentSandboxState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY(id));
  } catch {
    raw = mem.get(id) ?? null;
  }
  try {
    const v = raw ? (JSON.parse(raw) as ContentSandboxState) : null;
    return v ?? { draft: null, versions: [], publishes: 0 };
  } catch {
    return { draft: null, versions: [], publishes: 0 };
  }
}

function storeContent(id: string, st: ContentSandboxState) {
  const raw = JSON.stringify(st);
  try {
    localStorage.setItem(KEY(id), raw);
  } catch {
    mem.set(id, raw);
  }
}

function clearContent(id?: string) {
  try {
    if (id) localStorage.removeItem(KEY(id));
    else for (const k of Object.keys(localStorage)) if (k.startsWith("study-content-sandbox:")) localStorage.removeItem(k);
  } catch {
    if (id) mem.delete(id);
    else mem.clear();
  }
}

/** Backend piaskownicy: zapis w przeglądarce, ocena bezstanowo na serwerze. */
export function sandboxContentBackend(): ContentBackend {
  return {
    local: true,
    open: (id) => contentSandboxOpen(id, loadContent(id)),
    progress: (id, draft) => contentSandboxProgress(id, draft),
    save: async (id, revision, draft) => {
      storeContent(id, { ...loadContent(id), draft });
      return { ok: true, revision: revision + 1 };
    },
    publish: async (id, draft, meta) => {
      const st = loadContent(id);
      const r = await contentSandboxPublish(id, draft, meta, st.publishes, st.versions.at(-1)?.n ?? 0);
      if (!r.ok) return r;
      const v = r.versions[0];
      const versions = [...st.versions, { ...v, doc: draft }];
      storeContent(id, { draft, versions, publishes: r.publishes });
      return { ...r, versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })) };
    },
    reset: async (id) => {
      clearContent(id);
      return contentSandboxOpen(id, null);
    },
    // Piaskownica: plik zostaje tylko w tej karcie przeglądarki (nic nie trafia na serwer).
    upload: async (_id, file) => {
      const id = `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      LOCAL_FILES.set(id, URL.createObjectURL(file));
      return { ok: true, id };
    },
    fileUrl: (id) => LOCAL_FILES.get(id) ?? null,
  };
}

const LOCAL_FILES = new Map<string, string>();

const KIND: Record<string, string> = { keywords: "Frazy i intencje", page: "Podstrona", article: "Brief i artykuł", decide: "Decyzje na kartach", snippets: "Wyniki w Google", upload: "Pomelli i pliki" };

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

export function ContentSandbox({ scenarios }: { scenarios: ContentScenarioSummary[] }) {
  const backend = useMemo(() => sandboxContentBackend(), []);
  const [opened, setOpened] = useState<OpenedContent | null>(null);
  const [mount, setMount] = useState(0);
  const [error, setError] = useState("");
  const [states, setStates] = useState<Record<string, string>>({});

  const refresh = useCallback(
    () =>
      setStates(
        Object.fromEntries(
          scenarios.map((s) => {
            const st = loadContent(s.id);
            return [s.id, st.versions.length ? `Oddane (${st.versions.length})` : st.draft ? "W trakcie" : "Nie zaczęte"];
          }),
        ),
      ),
    [scenarios],
  );

  const open = useCallback(async (id: string | null) => {
    if (!id) return setOpened(null);
    const r = await contentSandboxOpen(id, loadContent(id));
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
      <ContentWorkspace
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
                if (!confirm("Wczytać wzorcowe rozwiązanie? Bieżąca praca zostanie zastąpiona.")) return;
                const r = await contentSandboxReference(opened.scenario.id);
                if (!r.ok) return setError(r.error);
                storeContent(opened.scenario.id, { ...loadContent(opened.scenario.id), draft: r.draft });
                await open(opened.scenario.id);
              }}
            >
              Wzorcowe rozwiązanie
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Wyczyścić to zadanie? Praca i wersje wrócą do stanu początkowego.")) return;
                clearContent(opened.scenario.id);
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
    <div className="gtm-root ct-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">SEO i treści · piaskownica prowadzącego (bez gry i punktów, stan w tej przeglądarce)</span>
        <a href="/symulator">Symulator kampanii</a>
        <a href="/symulator/automatyzacje">Automatyzacje</a>
        <a href="/panel">Panel</a>
      </div>
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>Symulator SEO i treści</h1>
        <p className="gtm-muted">
          Frazy i intencje, optymalizacja podstrony i brief z artykułem na przykładzie Szprychy (serwis rowerowy we Wrocławiu). Audyt liczy się na żywo, a podglądy pokazują wynik w Google, stronę w telefonie, „Przed / Po” i „Test 5 sekund”. Na zajęciach zadania uruchamiasz w zakładce „Gra” (paczka „SEO i treści”).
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
              if (!confirm("Wyczyścić całą piaskownicę SEO i treści?")) return;
              clearContent();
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
