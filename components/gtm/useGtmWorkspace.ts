"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Grade } from "@/lib/ads/model";
import type { GtmBackend, OpenedGtm, VersionMeta } from "@/lib/gtm/api-types";
import type { ContainerIssue } from "@/lib/gtm/engine";
import type { GtmDoc } from "@/lib/gtm/model";
import { stable } from "@/lib/gtm/stable";
import { useGt } from "./i18n";

const AUTOSAVE_MS = 1200;
const RETRY_MS = 4000;

export type SaveState = "saved" | "saving" | "dirty" | "error";
export type Message = { kind: "error" | "info"; text: string; offline?: boolean } | null;

const LOCAL = (id: string) => `study-gtm-draft:${id}`;

function remember(id: string, doc: GtmDoc) {
  try {
    localStorage.setItem(LOCAL(id), JSON.stringify(doc));
  } catch {
    /* brak miejsca albo prywatne okno */
  }
}

function forget(id: string) {
  try {
    localStorage.removeItem(LOCAL(id));
  } catch {
    /* bez znaczenia */
  }
}

/**
 * Stan obszaru roboczego GTM: szkic z autozapisem (jedno żądanie naraz), publikacja wersji z oceną.
 * Gdy połączenie zniknie, szkic leży w localStorage i zapis jest ponawiany.
 */
export function useGtmWorkspace({ backend, opened, onChanged }: { backend: GtmBackend; opened: OpenedGtm; onChanged?: () => void }) {
  const t = useGt();
  // Tłumacz dla efektu przywracania kopii: zmiana języka nie może go uruchomić drugi raz.
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const scenarioId = opened.scenario.id;
  // Klucz kopii lokalnej: scenariusz w danej sesji i u danego gracza.
  const id = backend.localKey ? `${backend.localKey}:${scenarioId}` : scenarioId;
  const [doc, setDocState] = useState<GtmDoc>(opened.draft);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [message, setMessage] = useState<Message>(null);
  const [versions, setVersions] = useState<VersionMeta[]>(opened.versions);
  const [live, setLive] = useState<GtmDoc | null>(opened.live);
  const [publishes, setPublishes] = useState(opened.publishes);
  const [grade, setGrade] = useState<Grade | null>(opened.grade);
  // Nowa ocena z serwera (np. po zmianie języka) zastępuje wyświetlaną; publikacja ustawia ją sama.
  const [gradeSrc, setGradeSrc] = useState(opened.grade);
  if (gradeSrc !== opened.grade) {
    setGradeSrc(opened.grade);
    setGrade(opened.grade);
  }
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<ContainerIssue[] | null>(null);

  const docRef = useRef(doc);
  const savedRef = useRef(doc);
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
        if (docRef.current !== savedRef.current) return flush();
        return;
      }
      const snapshot = docRef.current;
      if (snapshot === savedRef.current) return;
      setSaveState("saving");
      const run = (async () => {
        let r: Awaited<ReturnType<GtmBackend["save"]>>;
        try {
          r = await backend.save(scenarioId, revRef.current, snapshot);
        } catch {
          setSaveState("error");
          setMessage({ kind: "info", text: t("Brak połączenia z serwerem. Zmiany są bezpieczne w tej przeglądarce, ponawiam zapis…"), offline: true });
          timer.current = setTimeout(() => void flushRef.current(), RETRY_MS);
          return;
        }
        if (r.ok) {
          revRef.current = r.revision;
          savedRef.current = snapshot;
          if (docRef.current === snapshot) forget(id);
          setSaveState(docRef.current === snapshot ? "saved" : "dirty");
          setMessage((m) => (m?.offline ? null : m));
        } else if ("conflict" in r) {
          forget(id);
          revRef.current = r.revision;
          savedRef.current = r.draft;
          docRef.current = r.draft;
          setDocState(r.draft);
          setSaveState("saved");
          setMessage({ kind: "info", text: t("Obszar roboczy zmienił się w innej karcie: wczytałem najnowszą wersję.") });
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
    (next: GtmDoc | ((d: GtmDoc) => GtmDoc)) => {
      const value = typeof next === "function" ? next(docRef.current) : next;
      docRef.current = value;
      setDocState(value);
      setSaveState("dirty");
      if (!backend.local) remember(id, value);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flushRef.current(), backend.local ? 150 : AUTOSAVE_MS);
    },
    [backend.local, id],
  );

  // Kopia z localStorage po zerwanym połączeniu (ta sama przeglądarka): przywróć, jeśli różni się od serwera.
  useEffect(() => {
    if (backend.local) return;
    try {
      const raw = localStorage.getItem(LOCAL(id));
      if (!raw) return;
      const local = JSON.parse(raw) as GtmDoc;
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
  }, [backend.local, id, opened.draft, setDoc]);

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
        await flushRef.current();
        let r: Awaited<ReturnType<GtmBackend["publish"]>>;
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
