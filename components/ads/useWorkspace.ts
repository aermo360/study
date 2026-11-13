"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decide, nextRound, openScenario, publishCampaign, resetScenario, saveDraft, type OpenedScenario, type ResultsView } from "@/app/gra/ads-actions";
import type { Campaign, Decision, Grade, Issue } from "@/lib/ads/model";

const AUTOSAVE_MS = 1500;

export type SaveState = "saved" | "saving" | "dirty" | "error";
export type Message = { kind: "error" | "info"; text: string } | null;

/**
 * Stan konta reklamowego jednego scenariusza, wspólny dla platform: szkic z autozapisem (jedno żądanie naraz,
 * 1,5 s po ostatniej zmianie), publikacja, ocena, wyniki i decyzje w rundach. Wygląd robi workspace platformy.
 */
export function useWorkspace({ code, opened, rev, onChanged }: { code: string; opened: OpenedScenario; rev: number; onChanged: () => void }) {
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
      const run = (async () => {
        const r = await saveDraft(code, s.id, revRef.current, snapshot);
        if (r.ok) {
          revRef.current = r.revision;
          savedRef.current = snapshot;
          setSaveState(draftRef.current === snapshot ? "saved" : "dirty");
        } else if ("conflict" in r) {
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
      await run;
      inflight.current = null;
      if (ok && draftRef.current !== savedRef.current) timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    };
  });
  const flush = useCallback(() => flushRef.current(), []);

  const setDraft = useCallback(
    (c: Campaign) => {
      draftRef.current = c;
      setDraftState(c);
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
    },
    [flush],
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  // Prowadzący przewinął czas albo zmienił ustawienia: w rundach dociągamy wyniki.
  const lastRev = useRef(rev);
  useEffect(() => {
    if (!rounds || lastRev.current === rev) return;
    lastRev.current = rev;
    void openScenario(code, s.id).then((r) => {
      if (r.ok) setResults(r.opened.results);
    });
  }, [rev, rounds, code, s.id]);

  /** Publikacja; zwraca true, gdy się udała (wtedy workspace przechodzi do tabeli z wynikami). */
  const publish = async (): Promise<boolean> => {
    setBusy(true);
    setMessage(null);
    if (timer.current) clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    const r = await publishCampaign(code, s.id, draftRef.current);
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
    const r = await decide(code, s.id, d);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    setResults(r.results);
    setMessage({ kind: "info", text: `Zmiana zapisana: działa od dnia ${d.day}.` });
  };

  const next = async () => {
    const r = await nextRound(code, s.id);
    if (!r.ok) return setMessage({ kind: "error", text: r.error });
    setResults(r.results);
    onChanged();
  };

  /** Szkic wraca do stanu początkowego; zwraca nowy szkic albo null (anulowano / błąd). */
  const reset = async (): Promise<Campaign | null> => {
    if (!window.confirm("Zacząć od nowa? Szkic wróci do stanu początkowego (opublikowana wersja i punkty zostają).")) return null;
    const r = await resetScenario(code, s.id);
    if (!r.ok) {
      setMessage({ kind: "error", text: r.error });
      return null;
    }
    revRef.current = r.revision;
    savedRef.current = r.draft;
    draftRef.current = r.draft;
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
