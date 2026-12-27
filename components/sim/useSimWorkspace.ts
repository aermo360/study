"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGt } from "@/components/gtm/i18n";
import type { Grade } from "@/lib/ads/model";
import { stable } from "@/lib/gtm/stable";
import { copyFor, dropCopy, saveCopy } from "@/lib/local-copy";

const AUTOSAVE_MS = 1200;
const RETRY_MS = 4000;

export type SaveState = "saved" | "saving" | "dirty" | "error";
export type Message = { kind: "error" | "info"; text: string; offline?: boolean; /** Po konflikcie dwóch kart: wraca do wersji z tej karty. */ restore?: () => void } | null;

export type VersionMeta = { n: number; name: string; description: string; at: string };

/** Otwarte zadanie symulatora (GTM, automatyzacje): szkic, wersje, ocena. */
export type OpenedSim<D> = { scenario: { id: string }; draft: D; revision: number; versions: VersionMeta[]; live: D | null; publishes: number; grade: Grade | null };

type Fail = { ok: false; error: string; offline?: true };

/** Zapis i publikacja po stronie serwera (gra) albo przeglądarki (piaskownica). */
export type SimBackend<D, I> = {
  save: (scenarioId: string, revision: number, draft: D) => Promise<{ ok: true; revision: number } | { ok: false; error: string; conflict: true; revision: number; draft: D } | Fail>;
  publish: (
    scenarioId: string,
    draft: D,
    meta: { name: string; description: string },
  ) => Promise<{ ok: true; grade: Grade; versions: VersionMeta[]; live: D; publishes: number; revision: number } | { ok: false; error: string; issues?: I[] } | Fail>;
  local?: boolean;
  localKey?: string;
};

const LOCAL = (prefix: string, id: string) => `${prefix}:${id}`;

/** Znacznik tej karty: kopię szkicu kasuje tylko karta, która ją zapisała. */
const TAB = Math.random().toString(36).slice(2);

function remember(key: string, rev: number, doc: unknown) {
  try {
    saveCopy(localStorage, key, TAB, rev, doc);
  } catch {
    /* brak miejsca albo prywatne okno */
  }
}

function forget(key: string) {
  try {
    dropCopy(localStorage, key, TAB);
  } catch {
    /* bez znaczenia */
  }
}

/**
 * Stan obszaru roboczego symulatora: szkic z autozapisem (jedno żądanie naraz), publikacja wersji z oceną.
 * Gdy połączenie zniknie, szkic leży w localStorage (klucz `prefix:…`) i zapis jest ponawiany.
 */
export function useSimWorkspace<D, I>({ backend, opened, onChanged, prefix }: { backend: SimBackend<D, I>; opened: OpenedSim<D>; onChanged?: () => void; prefix: string }) {
  const t = useGt();
  // Tłumacz dla efektu przywracania kopii: zmiana języka nie może go uruchomić drugi raz.
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const scenarioId = opened.scenario.id;
  // Klucz kopii lokalnej: scenariusz w danej sesji i u danego gracza.
  const id = LOCAL(prefix, backend.localKey ? `${backend.localKey}:${scenarioId}` : scenarioId);
  const [doc, setDocState] = useState<D>(opened.draft);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [message, setMessage] = useState<Message>(null);
  const [versions, setVersions] = useState<VersionMeta[]>(opened.versions);
  const [live, setLive] = useState<D | null>(opened.live);
  const [publishes, setPublishes] = useState(opened.publishes);
  const [grade, setGrade] = useState<Grade | null>(opened.grade);
  // Nowa ocena z serwera (np. po zmianie języka) zastępuje wyświetlaną; publikacja ustawia ją sama.
  const [gradeSrc, setGradeSrc] = useState(opened.grade);
  if (gradeSrc !== opened.grade) {
    setGradeSrc(opened.grade);
    setGrade(opened.grade);
  }
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<I[] | null>(null);

  const docRef = useRef(doc);
  const savedRef = useRef(doc);
  const revRef = useRef(opened.revision);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const failRef = useRef(0);
  const conflicts = useRef(0);
  const setDocRef = useRef<(d: D) => void>(() => {});

  useEffect(() => {
    flushRef.current = async function flush(): Promise<void> {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (inflight.current) {
        await inflight.current;
        if (docRef.current !== savedRef.current) return flush();
        return;
      }
      const snapshot = docRef.current;
      if (snapshot === savedRef.current) return;
      setSaveState("saving");
      const run = (async () => {
        let r: Awaited<ReturnType<SimBackend<D, I>["save"]>>;
        try {
          r = await backend.save(scenarioId, revRef.current, snapshot);
        } catch {
          setSaveState("error");
          failRef.current++;
          // Po kilku nieudanych próbach (np. po aktualizacji symulatora na serwerze) pomaga odświeżenie strony:
          // kopia szkicu jest w localStorage i wraca sama po wczytaniu.
          setMessage({
            kind: "info",
            text:
              failRef.current >= 3
                ? t("Nie mogę zapisać zmian na serwerze (być może symulator został zaktualizowany). Twoje zmiany są bezpieczne w tej przeglądarce: odśwież stronę (F5), a wrócą automatycznie.")
                : t("Brak połączenia z serwerem. Zmiany są bezpieczne w tej przeglądarce, ponawiam zapis…"),
            offline: true,
          });
          timer.current = setTimeout(() => void flushRef.current(), RETRY_MS);
          return;
        }
        if (r.ok) {
          failRef.current = 0;
          revRef.current = r.revision;
          savedRef.current = snapshot;
          if (docRef.current === snapshot) forget(id);
          else if (!backend.local) remember(id, r.revision, docRef.current);
          setSaveState(docRef.current === snapshot ? "saved" : "dirty");
          setMessage((m) => (m?.offline ? null : m));
        } else if ("conflict" in r) {
          conflicts.current++;
          forget(id);
          revRef.current = r.revision;
          savedRef.current = r.draft;
          const mine = docRef.current;
          docRef.current = r.draft;
          setDocState(r.draft);
          setSaveState("saved");
          setMessage({
            kind: "info",
            text: t("Obszar roboczy zmienił się w innej karcie: wczytałem najnowszą wersję."),
            restore: () => {
              setDocRef.current(mine);
              setMessage(null);
            },
          });
        } else {
          setSaveState("error");
          setMessage({ kind: "error", text: t(r.error), offline: r.offline });
          if (r.offline) timer.current = setTimeout(() => void flushRef.current(), RETRY_MS);
        }
      })();
      inflight.current = run;
      await run;
      inflight.current = null;
      if (docRef.current !== savedRef.current && !timer.current) timer.current = setTimeout(() => void flushRef.current(), AUTOSAVE_MS);
    };
  }, [backend, id, scenarioId, t]);

  const setDoc = useCallback(
    (next: D | ((d: D) => D)) => {
      const value = typeof next === "function" ? (next as (d: D) => D)(docRef.current) : next;
      docRef.current = value;
      setDocState(value);
      setSaveState("dirty");
      if (!backend.local) remember(id, revRef.current, value);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flushRef.current(), backend.local ? 150 : AUTOSAVE_MS);
    },
    [backend.local, id],
  );

  useEffect(() => {
    setDocRef.current = setDoc;
  }, [setDoc]);

  // Kopia z localStorage po zerwanym połączeniu (ta sama przeglądarka): przywróć, jeśli różni się od serwera.
  useEffect(() => {
    if (backend.local) return;
    try {
      const local = copyFor(localStorage, id, opened.revision) as D | null;
      if (!local) return;
      if (stable(local) !== stable(opened.draft)) {
        const t = tRef.current;
        queueMicrotask(() => {
          setDoc(local);
          setMessage({ kind: "info", text: t("Przywróciłem niezapisane zmiany z tej przeglądarki.") });
        });
      } else forget(id);
    } catch {
      /* uszkodzona kopia */
    }
  }, [backend.local, id, opened.draft, opened.revision, setDoc]);

  useEffect(() => {
    const onHide = () => void flushRef.current();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flushRef.current();
    };
  }, []);

  const flush = useCallback(() => flushRef.current(), []);

  const publish = useCallback(
    async (meta: { name: string; description: string }) => {
      setBusy(true);
      setIssues(null);
      try {
        const before = conflicts.current;
        await flushRef.current();
        // Druga karta zapisała coś nowszego: najpierw pokazujemy tę wersję, a publikuje dopiero kolejne kliknięcie.
        if (conflicts.current !== before) return false;
        let r: Awaited<ReturnType<SimBackend<D, I>["publish"]>>;
        try {
          r = await backend.publish(scenarioId, docRef.current, meta);
        } catch {
          setMessage({ kind: "error", text: t("Brak połączenia z serwerem: spróbuj opublikować za chwilę.") });
          return false;
        }
        if (!r.ok) {
          if ("issues" in r && r.issues) setIssues(r.issues);
          setMessage({ kind: "error", text: t(r.error) });
          return false;
        }
        revRef.current = r.revision;
        setGrade(r.grade);
        setVersions(r.versions);
        setLive(r.live);
        setPublishes(r.publishes);
        setMessage(null);
        onChanged?.();
        return true;
      } finally {
        setBusy(false);
      }
    },
    [backend, scenarioId, onChanged, t],
  );

  return { doc, setDoc, saveState, message, setMessage, versions, live, publishes, grade, busy, issues, setIssues, publish, flush };
}
