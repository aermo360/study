"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setLanguage } from "@/app/gra/actions";
import { gtmHome, gtmOpen, gtmProgress, gtmPublish, gtmReset, gtmSave } from "@/app/gra/gtm-actions";
import { LangProvider, useLang } from "@/components/game/lang-context";
import type { Lang } from "@/lib/game/i18n";
import { gtmPack } from "@/lib/game/packs/gtm";
import { GTM_KIND_LABELS, GTM_STATUS_LABELS } from "@/lib/gtm/i18n/keys";
import type { GtmBackend, OpenedGtm } from "@/lib/gtm/api-types";
import { GtmWorkspace } from "./GtmWorkspace";
import { useGt } from "./i18n";
import { GtmLangSwitch } from "./ui";

type Home = Extract<Awaited<ReturnType<typeof gtmHome>>, { ok: true }>["home"];

const KIND = GTM_KIND_LABELS;
const STATUS = GTM_STATUS_LABELS;

export function gameGtmBackend(code: string, player = ""): GtmBackend {
  return {
    localKey: `${code}:${player}`,
    open: (id) => gtmOpen(code, id),
    save: (id, revision, draft) => gtmSave(code, id, revision, draft),
    publish: (id, draft, meta) => gtmPublish(code, id, draft, meta),
    reset: (id) => gtmReset(code, id),
    progress: (id, draft) => gtmProgress(code, id, draft),
  };
}

function hashScenario(): string | null {
  const m = /[#&]s=([a-z0-9-]+)/.exec(window.location.hash);
  return m ? m[1] : null;
}

/** Klient Menedżera tagów w grze: lista zadań i obszar roboczy wybranego zadania (stan widoku w adresie #s=…). */
export function GtmClient({ code, lang }: { code: string; lang?: Lang }) {
  return (
    // Bez `code`: język zapisuje u gracza GtmGame (po kolei, przed przeładowaniem tekstów).
    <LangProvider initial={lang} available={gtmPack.languages}>
      <GtmGame code={code} />
    </LangProvider>
  );
}

function GtmGame({ code }: { code: string }) {
  const { lang } = useLang();
  const t = useGt();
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

  // Zmiana języka: zapis u gracza po kolei (łańcuch), potem teksty zadań w nowym języku. Szkic zostaje bez zmian;
  // nowsza zmiana unieważnia odpowiedzi starszej (licznik), żeby szybkie PL → UA → RU skończyło się na RU.
  const applied = useRef(lang);
  const seq = useRef(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (lang === applied.current) return;
    applied.current = lang;
    const my = ++seq.current;
    chain.current = chain.current
      .then(() => setLanguage(code, lang))
      .catch(() => undefined)
      .then(async () => {
        if (my !== seq.current) return;
        void loadHome();
        const id = hashScenario();
        if (!id) return;
        const r = await gtmOpen(code, id);
        if (r.ok && my === seq.current) setOpened((o) => (o && o.scenario.id === id ? { ...o, scenario: r.opened.scenario, grade: r.opened.grade } : o));
      });
  }, [code, lang, loadHome]);

  const status = state?.status ?? home?.status ?? "running";

  // Obszar roboczy dopiero z listą zadań (nick gracza jest częścią klucza kopii lokalnej).
  if (opened && home) {
    return (
      <>
        {STATUS[status] && <div className="gtm-root" style={{ minHeight: 0 }}><div className="gtm-msg" style={{ margin: 0, borderRadius: 0 }}>{t(STATUS[status])}</div></div>}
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
        <span className="gtm-learn__badge">{t("Symulator do nauki")}</span>
        <span className="gtm-learn__title">{t("Menedżer tagów · to nie jest prawdziwy Google Tag Manager. Strony i piksele są symulowane.")}</span>
        <GtmLangSwitch />
      </div>
      {STATUS[status] && <div className="gtm-msg">{t(STATUS[status])}</div>}
      {error && (
        <div className="gtm-msg gtm-msg--error" role="alert">
          {t(error)}
          <button type="button" onClick={() => setError("")}>
            OK
          </button>
        </div>
      )}
      <main className="gtm-home">
        <h1 style={{ fontWeight: 400 }}>{t("Twoje zadania")}</h1>
        {home && (
          <p className="gtm-muted">
            {home.emoji} {home.nickname} · {t("Każde zadanie zapisuje się samo. Testuj w podglądzie, publikuj („Prześlij”), gdy wszystko działa: publikacja daje ocenę.")}
          </p>
        )}
        {!home ? (
          <p className="gtm-muted">{t("Wczytywanie…")}</p>
        ) : home.scenarios.length === 0 ? (
          <p className="gtm-muted">{t("Prowadzący nie wybrał jeszcze zadań.")}</p>
        ) : (
          <div className="gtm-home__grid">
            {home.scenarios.map((s) => (
              <a key={s.id} className="gtm-home__card" href={`#s=${s.id}`}>
                <span className="gtm-badge" style={{ marginLeft: 0, alignSelf: "flex-start" }}>
                  {t(KIND[s.kind])}
                </span>
                <h3>{s.title}</h3>
                <p>{s.lead}</p>
                <p className="gtm-small">
                  {t("ok. {n} min", { n: s.minutes })} · {s.status === "new" ? t("Nie zaczęte") : s.status === "draft" ? t("W trakcie") : s.pct !== null ? t("Ocena {pct}% · {points}/{max} pkt", { pct: s.pct, points: s.points ?? 0, max: s.maxPoints }) : t("Opublikowane")}
                </p>
              </a>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
