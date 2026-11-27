"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { gtmSandboxOpen, gtmSandboxPublish, gtmSandboxReference, type GtmSandboxState } from "@/app/symulator/gtm-actions";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import type { GtmScenarioSummary } from "@/lib/gtm/scenario-types";
import { GtmWorkspace } from "./GtmWorkspace";

const KEY = (id: string) => `study-gtm-sandbox:${id}`;
const mem = new Map<string, string>();

export function loadGtm(id: string): GtmSandboxState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY(id));
  } catch {
    raw = mem.get(id) ?? null;
  }
  try {
    const v = raw ? (JSON.parse(raw) as GtmSandboxState) : null;
    return v ?? { draft: null, versions: [], publishes: 0 };
  } catch {
    return { draft: null, versions: [], publishes: 0 };
  }
}

function storeGtm(id: string, st: GtmSandboxState) {
  const raw = JSON.stringify(st);
  try {
    localStorage.setItem(KEY(id), raw);
  } catch {
    mem.set(id, raw);
  }
}

function clearGtm(id?: string) {
  try {
    if (id) localStorage.removeItem(KEY(id));
    else for (const k of Object.keys(localStorage)) if (k.startsWith("study-gtm-sandbox:")) localStorage.removeItem(k);
  } catch {
    if (id) mem.delete(id);
    else mem.clear();
  }
}

/** Backend piaskownicy: zapis w przeglądarce, ocena bezstanowo na serwerze. */
export function sandboxGtmBackend(): GtmBackend {
  return {
    local: true,
    open: (id) => gtmSandboxOpen(id, loadGtm(id)),
    save: async (id, revision, draft) => {
      storeGtm(id, { ...loadGtm(id), draft });
      return { ok: true, revision: revision + 1 };
    },
    publish: async (id, draft, meta) => {
      const st = loadGtm(id);
      const r = await gtmSandboxPublish(id, draft, meta, st.publishes, st.versions.at(-1)?.n ?? 0);
      if (!r.ok) return r;
      const v = r.versions[0];
      const versions = [...st.versions, { ...v, doc: draft }];
      storeGtm(id, { draft, versions, publishes: r.publishes });
      return { ...r, versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })) };
    },
    reset: async (id) => {
      clearGtm(id);
      return gtmSandboxOpen(id, null);
    },
  };
}

const KIND: Record<string, string> = { brief: "Brief → wdrożenie", fix: "Napraw kontener", utm: "Linki UTM" };
const COURSES = [
  { id: "sma", label: "Social media Ads: piksele i konwersje (Szprycha)" },
  { id: "asm", label: "Analityka social media: GA4 i UTM (Lumi)" },
];

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

export function GtmSandbox({ scenarios }: { scenarios: GtmScenarioSummary[] }) {
  const backend = useMemo(() => sandboxGtmBackend(), []);
  const [opened, setOpened] = useState<OpenedGtm | null>(null);
  const [mount, setMount] = useState(0);
  const [error, setError] = useState("");
  const [states, setStates] = useState<Record<string, string>>({});

  const refresh = useCallback(
    () =>
      setStates(
        Object.fromEntries(
          scenarios.map((s) => {
            const st = loadGtm(s.id);
            return [s.id, st.versions.length ? `Opublikowane (${st.versions.length})` : st.draft ? "W trakcie" : "Nie zaczęte"];
          }),
        ),
      ),
    [scenarios],
  );

  const open = useCallback(async (id: string | null) => {
    if (!id) return setOpened(null);
    const r = await gtmSandboxOpen(id, loadGtm(id));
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
      <GtmWorkspace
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
                if (!confirm("Wczytać wzorcowe rozwiązanie? Bieżący obszar roboczy zostanie zastąpiony.")) return;
                const r = await gtmSandboxReference(opened.scenario.id);
                if (!r.ok) return setError(r.error);
                storeGtm(opened.scenario.id, { ...loadGtm(opened.scenario.id), draft: r.draft });
                await open(opened.scenario.id);
              }}
            >
              Wzorcowe rozwiązanie
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Wyczyścić ten scenariusz? Obszar roboczy i wersje wrócą do stanu początkowego.")) return;
                clearGtm(opened.scenario.id);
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
    <div className="gtm-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">Symulator do nauki</span>
        <span className="gtm-learn__title">Menedżer tagów · piaskownica prowadzącego (bez gry i punktów, stan w tej przeglądarce)</span>
        <a href="/symulator">Symulator kampanii</a>
        <a href="/panel">Panel</a>
      </div>
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>Symulator Menedżera tagów</h1>
        <p className="gtm-muted">
          To nie jest prawdziwy Menedżer tagów Google. Strony sklepów są symulowane, a tagi „wysyłają” dane tylko do podglądu w symulatorze. Na zajęciach uruchamiasz zadania w zakładce „Gra” (paczka „Tag Manager”).
        </p>
        {error && (
          <div className="gtm-msg gtm-msg--error">
            {error}
            <button type="button" onClick={() => setError("")}>
              OK
            </button>
          </div>
        )}
        {COURSES.map((c) => (
          <section key={c.id}>
            <h2 style={{ fontSize: 18, fontWeight: 500, margin: "24px 0 12px" }}>{c.label}</h2>
            <div className="gtm-home__grid">
              {scenarios
                .filter((s) => s.course === c.id)
                .map((s) => (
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
          </section>
        ))}
        <p style={{ marginTop: 24 }}>
          <button
            type="button"
            className="gtm-btn"
            onClick={() => {
              if (!confirm("Wyczyścić całą piaskownicę Menedżera tagów?")) return;
              clearGtm();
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
