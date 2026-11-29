"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gtmSandboxOpen, gtmSandboxProgress, gtmSandboxPublish, gtmSandboxReference, type GtmSandboxState } from "@/app/symulator/gtm-actions";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import { LangProvider, useLang } from "@/components/game/lang-context";
import type { Lang } from "@/lib/game/i18n";
import { gtmPack } from "@/lib/game/packs/gtm";
import { GTM_COURSES, GTM_KIND_LABELS } from "@/lib/gtm/i18n/keys";
import type { GtmScenarioSummary } from "@/lib/gtm/scenario-types";
import { GtmWorkspace } from "./GtmWorkspace";
import { useGt } from "./i18n";
import { GtmLangSwitch } from "./ui";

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
export function sandboxGtmBackend(lang: Lang = "pl"): GtmBackend {
  return {
    local: true,
    open: (id) => gtmSandboxOpen(id, loadGtm(id), lang),
    progress: (id, draft) => gtmSandboxProgress(id, draft, lang),
    save: async (id, revision, draft) => {
      storeGtm(id, { ...loadGtm(id), draft });
      return { ok: true, revision: revision + 1 };
    },
    publish: async (id, draft, meta) => {
      const st = loadGtm(id);
      const r = await gtmSandboxPublish(id, draft, meta, st.publishes, st.versions.at(-1)?.n ?? 0, lang);
      if (!r.ok) return r;
      const v = r.versions[0];
      const versions = [...st.versions, { ...v, doc: draft }];
      storeGtm(id, { draft, versions, publishes: r.publishes });
      return { ...r, versions: versions.map(({ n, name, description, at }) => ({ n, name, description, at })) };
    },
    reset: async (id) => {
      clearGtm(id);
      return gtmSandboxOpen(id, null, lang);
    },
  };
}

const KIND: Record<string, string> = { ...GTM_KIND_LABELS, brief: "Brief → wdrożenie" };
const COURSES = GTM_COURSES;

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

export function GtmSandbox({ lists }: { lists: Record<Lang, GtmScenarioSummary[]> }) {
  return (
    <LangProvider available={gtmPack.languages}>
      <Sandbox lists={lists} />
    </LangProvider>
  );
}

function Sandbox({ lists }: { lists: Record<Lang, GtmScenarioSummary[]> }) {
  const { lang } = useLang();
  const t = useGt();
  const scenarios = lists[lang];
  const backend = useMemo(() => sandboxGtmBackend(lang), [lang]);
  const [opened, setOpened] = useState<OpenedGtm | null>(null);
  const [mount, setMount] = useState(0);
  const [error, setError] = useState("");
  // Stan zadań bez tekstu (tekst w języku ucznia dopiero przy renderowaniu).
  const [states, setStates] = useState<Record<string, { versions: number; draft: boolean }>>({});

  // Język i otwarte zadanie w refach: otwieranie i synchronizacja z adresem nie zależą od języka,
  // więc zmiana języka nie montuje obszaru roboczego od nowa. Licznik odrzuca spóźnione odpowiedzi.
  const langRef = useRef(lang);
  const openedRef = useRef<OpenedGtm | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    openedRef.current = opened;
  }, [opened]);

  const refresh = useCallback(
    () =>
      setStates(
        Object.fromEntries(
          lists.pl.map((s) => {
            const st = loadGtm(s.id);
            return [s.id, { versions: st.versions.length, draft: !!st.draft }];
          }),
        ),
      ),
    [lists],
  );

  const open = useCallback(async (id: string | null) => {
    const my = ++seq.current;
    if (!id) return setOpened(null);
    const r = await gtmSandboxOpen(id, loadGtm(id), langRef.current);
    if (my !== seq.current) return;
    if (r.ok) {
      setOpened(r.opened);
      setMount((m) => m + 1);
    } else setError(r.error);
  }, []);

  // Zmiana języka: teksty zadania i oceny w nowym języku; szkic i otwarte okna zostają.
  useEffect(() => {
    if (lang === langRef.current) return;
    langRef.current = lang;
    const id = hashScenario();
    if (!id) return;
    const my = ++seq.current;
    void gtmSandboxOpen(id, loadGtm(id), lang).then((r) => {
      if (my !== seq.current || !r.ok) return;
      if (openedRef.current?.scenario.id === id) setOpened((o) => (o ? { ...o, scenario: r.opened.scenario, grade: r.opened.grade } : o));
      else {
        setOpened(r.opened);
        setMount((m) => m + 1);
      }
    });
  }, [lang]);

  useEffect(() => {
    const sync = () => {
      refresh();
      void open(hashScenario());
    };
    const tm = setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(tm);
      window.removeEventListener("hashchange", sync);
    };
  }, [open, refresh]);

  const label = (id: string) => {
    const st = states[id];
    return !st ? t("Nie zaczęte") : st.versions ? t("Opublikowane ({n})", { n: st.versions }) : st.draft ? t("W trakcie") : t("Nie zaczęte");
  };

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
                if (!confirm(t("Wczytać wzorcowe rozwiązanie? Bieżący obszar roboczy zostanie zastąpiony."))) return;
                const r = await gtmSandboxReference(opened.scenario.id, lang);
                if (!r.ok) return setError(r.error);
                storeGtm(opened.scenario.id, { ...loadGtm(opened.scenario.id), draft: r.draft });
                await open(opened.scenario.id);
              }}
            >
              {t("Wzorcowe rozwiązanie")}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirm(t("Wyczyścić ten scenariusz? Obszar roboczy i wersje wrócą do stanu początkowego."))) return;
                clearGtm(opened.scenario.id);
                await open(opened.scenario.id);
              }}
            >
              {t("Wyczyść")}
            </button>
          </>
        }
      />
    );
  }

  return (
    <div className="gtm-root">
      <div className="gtm-learn">
        <span className="gtm-learn__badge">{t("Symulator do nauki")}</span>
        <span className="gtm-learn__title">{t("Menedżer tagów · piaskownica prowadzącego (bez gry i punktów, stan w tej przeglądarce)")}</span>
        <GtmLangSwitch />
        <a href="/symulator">{t("Symulator kampanii")}</a>
        <a href="/panel">{t("Panel")}</a>
      </div>
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>{t("Symulator Menedżera tagów")}</h1>
        <p className="gtm-muted">
          {t("To nie jest prawdziwy Menedżer tagów Google. Strony sklepów są symulowane, a tagi „wysyłają” dane tylko do podglądu w symulatorze. Na zajęciach uruchamiasz zadania w zakładce „Gra” (paczka „Tag Manager”).")}
        </p>
        {error && (
          <div className="gtm-msg gtm-msg--error">
            {t(error)}
            <button type="button" onClick={() => setError("")}>
              OK
            </button>
          </div>
        )}
        {COURSES.map((c) => (
          <section key={c.id}>
            <h2 style={{ fontSize: 18, fontWeight: 500, margin: "24px 0 12px" }}>{t(c.label)}</h2>
            <div className="gtm-home__grid">
              {scenarios
                .filter((s) => s.course === c.id)
                .map((s) => (
                  <a key={s.id} className="gtm-home__card" href={`#s=${s.id}`}>
                    <span className="gtm-badge" style={{ marginLeft: 0, alignSelf: "flex-start" }}>
                      {t(KIND[s.kind])}
                    </span>
                    <h3>{s.title}</h3>
                    <p>{s.lead}</p>
                    <p className="gtm-small">
                      {t("ok. {n} min", { n: s.minutes })} · {label(s.id)}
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
              if (!confirm(t("Wyczyścić całą piaskownicę Menedżera tagów?"))) return;
              clearGtm();
              refresh();
            }}
          >
            {t("Wyczyść całą piaskownicę")}
          </button>
        </p>
      </main>
    </div>
  );
}
