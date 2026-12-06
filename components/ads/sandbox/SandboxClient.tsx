"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { sandboxOpen, sandboxReference } from "@/app/symulator/actions";
import type { OpenedScenario } from "@/app/gra/ads-actions";
import type { ScenarioSummary } from "@/lib/ads/scenarios";
import { GoogleWorkspace } from "../google/GoogleWorkspace";
import { MetaWorkspace } from "../meta/MetaWorkspace";
import { RedditWorkspace } from "../reddit/RedditWorkspace";
import { LinkedInWorkspace } from "../linkedin/LinkedInWorkspace";
import { TikTokWorkspace } from "../tiktok/TikTokWorkspace";
import { Icon } from "../ui";
import { clearState, loadState, sandboxBackend, storeState } from "./sandboxBackend";

const KIND: Record<string, string> = { brief: "Brief → kampania", fix: "Napraw konto", rounds: "Rundy optymalizacji" };
const PLATFORMS: { id: string; label: string }[] = [
  { id: "meta", label: "Meta" },
  { id: "tiktok", label: "TikTok" },
  { id: "google", label: "Google Ads" },
  { id: "reddit", label: "Reddit" },
  { id: "linkedin", label: "LinkedIn" },
];
const WORKSPACES = { meta: MetaWorkspace, tiktok: TikTokWorkspace, google: GoogleWorkspace, reddit: RedditWorkspace, linkedin: LinkedInWorkspace } as const;

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

type CardState = "new" | "draft" | "published";
const CARD_LABEL: Record<CardState, string> = { new: "Nie zaczęte", draft: "W trakcie", published: "Opublikowane" };

function stateOf(sc: ScenarioSummary): CardState {
  const s = loadState(sc.id);
  /* W rundach kampania startuje już opublikowana, więc liczy się tylko postęp: decyzje albo przewinięte dni. */
  if (sc.kind === "rounds") return s.decisions.length > 0 || s.day !== null ? "draft" : "new";
  if (s.published) return "published";
  return s.draft ? "draft" : "new";
}

/**
 * Piaskownica prowadzącego: wszystkie gotowe scenariusze wszystkich platform, bez sesji gry i bez punktów.
 * Stan każdego scenariusza zostaje w tej przeglądarce; wzorcowe rozwiązanie można wczytać jednym kliknięciem.
 */
export function SandboxClient({ scenarios }: { scenarios: ScenarioSummary[] }) {
  const backend = useMemo(() => sandboxBackend(), []);
  const [opened, setOpened] = useState<OpenedScenario | null>(null);
  const [mount, setMount] = useState(0);
  const [error, setError] = useState("");
  const [states, setStates] = useState<Record<string, CardState>>({});

  const refreshCards = useCallback(() => setStates(Object.fromEntries(scenarios.map((sc) => [sc.id, stateOf(sc)]))), [scenarios]);

  const open = useCallback(async (id: string | null) => {
    if (!id) return setOpened(null);
    const r = await sandboxOpen(id, loadState(id));
    if (r.ok) {
      setOpened(r.opened);
      setMount((m) => m + 1);
    } else {
      setError(r.error);
      setOpened(null);
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      refreshCards();
      void open(hashScenario());
    };
    const t = setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", sync);
    };
  }, [open, refreshCards]);

  const loadReference = async () => {
    if (!opened) return;
    if (!window.confirm("Wczytać wzorcowe rozwiązanie? Twój obecny szkic w tym scenariuszu zostanie zastąpiony.")) return;
    const r = await sandboxReference(opened.scenario.id);
    if (!r.ok) return setError(r.error);
    storeState(opened.scenario.id, { ...loadState(opened.scenario.id), draft: r.draft });
    await open(opened.scenario.id);
  };

  const clearOne = async () => {
    if (!opened) return;
    if (!window.confirm("Wyczyścić ten scenariusz? Szkic, publikacja i decyzje wrócą do stanu początkowego.")) return;
    clearState(opened.scenario.id);
    await open(opened.scenario.id);
  };

  const clearAll = () => {
    if (!window.confirm("Wyczyścić całą piaskownicę? Wszystkie scenariusze wrócą do stanu początkowego.")) return;
    clearState();
    refreshCards();
  };

  const back = () => {
    history.pushState(null, "", window.location.pathname);
    setOpened(null);
    refreshCards();
  };

  const Workspace = opened ? WORKSPACES[opened.scenario.platform] : null;

  return (
    <div className="ads-root">
      <div className="ads-ribbon" role="note">
        <strong>Symulator do nauki</strong> · to nie jest prawdziwy menedżer reklam ani produkt Meta, TikToka, Google, Reddita czy LinkedIna. Budżety są wirtualne. Stan interfejsu: listopad 2026.
      </div>
      <div className="ads-sandbox" role="note">
        <span className="ads-sandbox__tag">Piaskownica</span>
        <span className="ads-sandbox__text">Bez gry i bez punktów. Stan zostaje w tej przeglądarce.</span>
        <span className="ads-sandbox__tools">
          {opened && opened.scenario.kind !== "rounds" && (
            <button type="button" className="ads-btn ads-btn--small" onClick={() => void loadReference()}>
              <Icon name="spark" size={14} /> Wzorcowe rozwiązanie
            </button>
          )}
          {opened && (
            <button type="button" className="ads-btn ads-btn--small" onClick={() => void clearOne()}>
              <Icon name="trash" size={14} /> Wyczyść scenariusz
            </button>
          )}
          <a className="ads-btn ads-btn--small" href="/symulator/tagi">
            Menedżer tagów
          </a>
          <a className="ads-btn ads-btn--small" href="/symulator/automatyzacje">
            Automatyzacje z AI
          </a>
          <a className="ads-btn ads-btn--small" href="/panel">
            <Icon name="back" size={14} /> Panel
          </a>
        </span>
      </div>
      {error && (
        <div className="ads-banner ads-banner--error" role="alert">
          {error}
          <button type="button" className="ads-iconbtn" aria-label="Zamknij" onClick={() => setError("")}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {opened ? (
        Workspace ? (
          <Workspace key={`${opened.scenario.id}:${mount}`} backend={backend} opened={opened} rev={0} onBack={back} onChanged={refreshCards} />
        ) : (
          <p className="ads-page">Ta platforma będzie dostępna wkrótce.</p>
        )
      ) : (
        <main className="ads-home">
          <header className="ads-home__head">
            <h1>Symulator kampanii</h1>
            <p>Wszystkie konfiguratory i zadania do samodzielnego przejrzenia. Studenci tego nie widzą; na zajęciach uruchamiasz je w zakładce „Gra”.</p>
          </header>
          {PLATFORMS.map((p) => {
            const list = scenarios.filter((sc) => sc.platform === p.id);
            if (list.length === 0) return null;
            return (
              <section key={p.id} className="ads-sandbox__group">
                <h2>{p.label}</h2>
                <ol className="ads-cards">
                  {list.map((sc) => (
                    <li key={sc.id}>
                      <a className="ads-scenario" href={`#s=${sc.id}`}>
                        <span className={`ads-pill ads-pill--${sc.kind}`}>{KIND[sc.kind]}</span>
                        <span className={`ads-scenario__platform ads-scenario__platform--${sc.platform}`}>{p.label}</span>
                        <strong>{sc.title}</strong>
                        <span>{sc.lead}</span>
                        <span className="ads-scenario__foot">
                          <span>ok. {sc.minutes} min</span>
                          <span>{CARD_LABEL[states[sc.id] ?? "new"]}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
          <p>
            <button type="button" className="ads-btn" onClick={clearAll}>
              <Icon name="trash" size={14} /> Wyczyść całą piaskownicę
            </button>
          </p>
        </main>
      )}
    </div>
  );
}
