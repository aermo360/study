"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OpenedScenario, ResultsView } from "@/app/gra/ads-actions";
import type { AdsBackend } from "./backend";
import { useTx } from "./i18n";
import type { Campaign, Decision, Grade, Issue } from "@/lib/ads/model";

const AUTOSAVE_MS = 1500;
/** Po zerwanym połączeniu ponawiamy zapis co tyle (np. restart serwera trwa kilkanaście sekund). */
const RETRY_MS = 4000;

/** Wynik żądania, które nie doszło do serwera (brak połączenia). */
const lost = (error: string) => ({ ok: false as const, error, offline: true as const });

export type SaveState = "saved" | "saving" | "dirty" | "error";
/** `offline`: komunikat o zerwanym połączeniu (znika sam po udanym zapisie). */
export type Message = { kind: "error" | "info"; text: string; offline?: boolean } | null;

/**
 * Stan konta reklamowego jednego scenariusza, wspólny dla platform: szkic z autozapisem (jedno żądanie naraz,
 * 1,5 s po ostatniej zmianie), publikacja, ocena, wyniki i decyzje w rundach. Wygląd robi workspace platformy.
 */
export function useWorkspace({ backend, opened, rev, onChanged }: { backend: AdsBackend; opened: OpenedScenario; rev: number; onChanged: () => void }) {
  const t = useTx();
  const s = opened.scenario;
  const rounds = s.kind === "rounds";

  const [draft, setDraftState] = useState<Campaign>(opened.draft);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [busy, setBusy] = useState(false);
  const [published, setPublished] = useState(opened.published);
  const [publishes, setPublishes] = useState(opened.publishes);
  const [grade, setGrade] = useState<Grade | null>(opened.grade);
  const [results, setResults] = useState<ResultsView | null>(opened.results);
  const [message, setMessage] = useState<Message>(null);
  const [serverIssues, setServerIssues] = useState<Issue[] | null>(null);

  const draftRef = useRef(draft);
  const savedRef = useRef(draft);
  const revRef = useRef(opened.revision);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    flushRef.current = async function flush(): Promise<void> {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (inflight.current) {
        await inflight.current;
        if (draftRef.current !== savedRef.current) return flush();
        return;
      }
      const snapshot = draftRef.current;
      if (snapshot === savedRef.current) return;
      setSaveState("saving");
      let ok = true;
      let offline = false;
      const run = (async () => {
        let r: Awaited<ReturnType<typeof backend.save>>;
        try {
          r = await backend.save(s.id, revRef.current, snapshot);
        } catch {
          // Brak połączenia (np. restart serwera przy wdrożeniu): zmiany zostają w przeglądarce, zapis ponowimy.
          ok = false;
          offline = true;
          setSaveState("error");
          setMessage({ kind: "info", text: t("Brak połączenia z serwerem. Zmiany są bezpieczne w tej przeglądarce, ponawiam zapis…"), offline: true });
          return;
        }
        if (r.ok) {
          revRef.current = r.revision;
          savedRef.current = snapshot;
          if (draftRef.current === snapshot) forgetLocal();
          setSaveState(draftRef.current === snapshot ? "saved" : "dirty");
          setMessage((m) => (m?.offline ? null : m));
        } else if ("conflict" in r) {
          forgetLocal();
          revRef.current = r.revision;
          savedRef.current = r.draft;
          draftRef.current = r.draft;
          setDraftState(r.draft);
          setSaveState("saved");
          setMessage({ kind: "info", text: r.error });
        } else {
          ok = false;
          setSaveState("error");
          setMessage({ kind: "error", text: r.error });
        }
      })();
      inflight.current = run;
      try {
        await run;
      } finally {
        inflight.current = null;
      }
      if (offline) timer.current = setTimeout(() => void flush(), RETRY_MS);
      else if (ok && draftRef.current !== savedRef.current) timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    };
  });
  const flush = useCallback(() => flushRef.current(), []);

  // Kopia niezapisanych zmian w przeglądarce: gdy strona się odświeży, zanim serwer je przyjmie, wracają.
  const localKey = `ads-unsaved:${typeof window === "undefined" ? "" : window.location.pathname}:${s.id}`;
  const rememberLocal = useCallback(
    (c: Campaign) => {
      try {
        window.localStorage.setItem(localKey, JSON.stringify({ rev: revRef.current, draft: c }));
      } catch {
        /* prywatne okno albo pełna pamięć: zostaje autozapis */
      }
    },
    [localKey],
  );
  const forgetLocalRef = useRef(() => {});
  useEffect(() => {
    forgetLocalRef.current = () => {
      try {
        window.localStorage.removeItem(localKey);
      } catch {
        /* jw. */
      }
    };
  }, [localKey]);
  function forgetLocal() {
    forgetLocalRef.current();
  }

  const setDraft = useCallback(
    (c: Campaign) => {
      rememberLocal(c);
      draftRef.current = c;
      setDraftState(c);
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    },
    [flush, rememberLocal],
  );

  // Po otwarciu: jeśli w przeglądarce została nowsza wersja tej samej rewizji (zapis nie zdążył), przywracamy ją.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || rounds) return;
    let saved: { rev: number; draft: Campaign } | null = null;
    try {
      saved = JSON.parse(window.localStorage.getItem(localKey) ?? "null");
    } catch {
      saved = null;
    }
    if (!saved?.draft) return void (restored.current = true);
    if (saved.rev !== opened.revision || JSON.stringify(saved.draft) === JSON.stringify(opened.draft)) {
      restored.current = true;
      return forgetLocal();
    }
    // Znacznik dopiero w odroczonym wywołaniu: podwójne zamontowanie (tryb deweloperski Reacta) nie zgubi przywrócenia.
    const later = setTimeout(() => {
      if (restored.current) return;
      restored.current = true;
      setDraft(saved!.draft);
      setMessage({ kind: "info", text: t("Przywrócono niezapisane zmiany z tej przeglądarki. Zapisuję je teraz.") });
    }, 0);
    return () => clearTimeout(later);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  // Zamknięcie albo odświeżenie karty w ciągu 1,5 s od zmiany: zapis od razu. Zapis na serwer może nie zdążyć,
  // więc w grze przeglądarka dodatkowo pyta, czy wyjść; piaskownica zapisuje lokalnie i synchronicznie.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (draftRef.current === savedRef.current) return;
      void flush();
      if (!backend.local) e.preventDefault();
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [backend, flush]);

  // Prowadzący przewinął czas albo zmienił ustawienia: w rundach dociągamy wyniki.
  const lastRev = useRef(rev);
  useEffect(() => {
    if (!rounds || lastRev.current === rev) return;
    lastRev.current = rev;
    void backend.open(s.id).then((r) => {
      if (r.ok) setResults(r.opened.results);
    });
  }, [rev, rounds, backend, s.id]);

  /** Publikacja; zwraca true, gdy się udała (wtedy workspace przechodzi do tabeli z wynikami). */
  const publish = async (): Promise<boolean> => {
    setBusy(true);
    setMessage(null);
    if (timer.current) clearTimeout(timer.current);
    let r: Awaited<ReturnType<typeof backend.publish>>;
    try {
      if (inflight.current) await inflight.current;
      r = await backend.publish(s.id, draftRef.current);
    } catch {
      setBusy(false);
      setMessage({ kind: "error", text: t("Brak połączenia z serwerem. Kampania nie została opublikowana; zmiany są w przeglądarce. Spróbuj za chwilę."), offline: true });
      if (draftRef.current !== savedRef.current) timer.current = setTimeout(() => void flush(), RETRY_MS);
      return false;
    }
    setBusy(false);
    if (!r.ok) {
      setMessage({ kind: "error", text: r.error });
      return false;
    }
    if ("issues" in r.outcome) {
      setServerIssues(r.outcome.issues);
      return false;
    }
    revRef.current = r.outcome.revision;
    savedRef.current = draftRef.current;
    forgetLocal();
    setSaveState("saved");
    setPublished(true);
    setPublishes(r.outcome.publishes);
    setGrade(r.outcome.grade);
    setResults(r.outcome.results);
    onChanged();
    window.scrollTo({ top: 0 });
    return true;
  };

  const decideNow = async (d: Decision) => {
    setMessage(null);
    const r = await backend.decide(s.id, d).catch(() => lost(t("Brak połączenia z serwerem. Decyzja nie została zapisana; spróbuj za chwilę.")));
    if (!r.ok) return setMessage({ kind: "error", text: r.error, offline: "offline" in r });
    setResults(r.results);
    setMessage({ kind: "info", text: t("Zmiana zapisana: działa od dnia {day}.", { day: d.day }) });
  };

  const next = async () => {
    const r = await backend.next(s.id).catch(() => lost(t("Brak połączenia z serwerem. Spróbuj za chwilę.")));
    if (!r.ok) return setMessage({ kind: "error", text: r.error, offline: "offline" in r });
    setResults(r.results);
    onChanged();
  };

  /** Szkic wraca do stanu początkowego; zwraca nowy szkic albo null (anulowano / błąd). */
  const reset = async (): Promise<Campaign | null> => {
    if (!window.confirm(t("Zacząć od nowa? Szkic wróci do stanu początkowego (opublikowana wersja i punkty zostają)."))) return null;
    const r = await backend.reset(s.id).catch(() => lost(t("Brak połączenia z serwerem. Spróbuj za chwilę.")));
    if (!r.ok) {
      setMessage({ kind: "error", text: r.error, offline: "offline" in r });
      return null;
    }
    revRef.current = r.revision;
    savedRef.current = r.draft;
    draftRef.current = r.draft;
    forgetLocal();
    setDraftState(r.draft);
    setSaveState("saved");
    return r.draft;
  };

  return {
    scenario: s,
    rounds,
    draft,
    setDraft,
    saveState,
    flush,
    busy,
    published,
    publishes,
    grade,
    results,
    message,
    setMessage,
    serverIssues,
    setServerIssues,
    publish,
    decide: decideNow,
    next,
    reset,
  };
}
